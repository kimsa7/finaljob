import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@opensearch-project/opensearch';
import type { Job, JobFilterQuery } from '@job1838/contracts';
import { embed } from './embedding.js';
import {
  JOBS_ALIAS,
  JOBS_INDEX,
  JOBS_PIPELINE,
  jobsIndexBody,
  jobsPipelineBody,
  searchBody,
  bm25Query,
  type JobSearchDoc,
} from './search-query.js';

// The index/pipeline bodies are plain JSON verified against the live cluster;
// route them through the client's request types at the call boundary.
type CreateIndexBody = NonNullable<Parameters<Client['indices']['create']>[0]>['body'];
type PutPipelineBody = NonNullable<Parameters<Client['searchPipeline']['put']>[0]>['body'];

/**
 * OpenSearch hybrid matching (PRD §7: BM25 + kNN, fa/en/hy analyzers).
 * Degrades honestly: if the cluster is down at boot or a query fails,
 * `ready` stays false / the caller falls back to Prisma substring search.
 */
@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger(SearchService.name);
  private readonly client: Client;
  private ready = false;

  constructor(config: ConfigService) {
    this.client = new Client({ node: config.get<string>('OPENSEARCH_URL') ?? 'http://localhost:9200' });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.bootstrap();
      this.ready = true;
      this.logger.log('OpenSearch ready (jobs index + hybrid pipeline)');
    } catch (err) {
      this.ready = false;
      this.logger.error('OpenSearch unavailable — jobs search falls back to database substring matching', err as Error);
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  private async bootstrap(): Promise<void> {
    const exists = await this.client.indices.exists({ index: JOBS_INDEX });
    if (!exists.body) {
      await this.client.indices.create({ index: JOBS_INDEX, body: jobsIndexBody as unknown as CreateIndexBody });
    }
    await this.client.searchPipeline.put({ id: JOBS_PIPELINE, body: jobsPipelineBody as unknown as PutPipelineBody });
  }

  /** Same content analyzed by all three locale chains — cross-locale recall. */
  toDoc(job: Job): JobSearchDoc {
    const description = `${job.description}\n${job.skills.map((s) => s.name).join(' ')}`;
    return {
      jobId: job.id,
      status: job.status,
      city: job.city,
      employmentType: job.employmentType,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      skillIds: job.skills.map((s) => s.id),
      publishedAt: job.publishedAt,
      title_fa: job.title,
      description_fa: description,
      title_en: job.title,
      description_en: description,
      title_hy: job.title,
      description_hy: description,
      embedding: embed(`${job.title} ${description}`),
    };
  }

  async indexJob(job: Job): Promise<void> {
    await this.client.index({
      index: JOBS_ALIAS,
      id: job.id,
      body: this.toDoc(job),
      refresh: 'wait_for',
    });
  }

  async removeJob(jobId: string): Promise<void> {
    await this.client.delete({ index: JOBS_ALIAS, id: jobId, refresh: 'wait_for' });
  }

  async reindexAll(jobs: Job[]): Promise<void> {
    if (jobs.length === 0) return;
    const operations = jobs.flatMap((job) => [
      { index: { _index: JOBS_ALIAS, _id: job.id } },
      this.toDoc(job),
    ]);
    await this.client.bulk({ body: operations, refresh: 'wait_for' });
  }

  /** Returns ranked job ids + total. Throws on failure so the caller can fall back. */
  async searchJobs(filters: JobFilterQuery & { q: string }): Promise<{ ids: string[]; total: number }> {
    const vector = embed(filters.q);
    const body = searchBody(filters.q, vector, filters);
    let res;
    try {
      res = await this.client.search({ index: JOBS_ALIAS, body, search_pipeline: JOBS_PIPELINE });
    } catch (err) {
      // Hybrid/pipeline failure → BM25-only retry (still analyzer-aware).
      this.logger.warn(`hybrid search failed, retrying BM25-only: ${(err as Error).message}`);
      res = await this.client.search({
        index: JOBS_ALIAS,
        body: { ...body, query: bm25Query(filters.q, filters.locale, filters) },
      });
    }
    const hits = res.body.hits;
    const total = typeof hits.total === 'number' ? hits.total : (hits.total?.value ?? 0);
    const ids = hits.hits.map((h) => (h._source as { jobId: string }).jobId);
    return { ids, total };
  }
}