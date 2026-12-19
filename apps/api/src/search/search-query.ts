import type { JobFilterQuery } from '@job1838/contracts';
import { EMBEDDING_DIM } from './embedding.js';

export const JOBS_INDEX = 'jobs_v1';
export const JOBS_ALIAS = 'jobs';
export const JOBS_PIPELINE = 'jobs-hybrid';

/** Per-locale analyzer chains — verified against OpenSearch 3.8 (_analyze). */
export const jobsIndexBody = {
  settings: {
    index: {
      knn: true,
      number_of_shards: 1,
      number_of_replicas: 0,
    },
    analysis: {
      char_filter: {
        fa_zwnj: {
          type: 'mapping',
          mappings: ['\u200C => ', '\u200E => ', '\u200F => '],
        },
      },
      filter: {
        fa_stop: {
          type: 'stop',
          stopwords: ['و', 'در', 'به', 'از', 'که', 'این', 'را', 'با', 'برای', 'آن', 'یک', 'است', 'بود', 'شد', 'یا', 'اما', 'اگر', 'تا', 'هم', 'نیز', 'بر', 'هر', 'همه', 'هیچ', 'پس', 'روی', 'بین'],
        },
        fa_stem: { type: 'stemmer', name: 'persian' },
        en_stop: { type: 'stop', stopwords: '_english_' },
        en_stem: { type: 'stemmer', name: 'english' },
      },
      analyzer: {
        fa_text: {
          type: 'custom',
          char_filter: ['fa_zwnj'],
          tokenizer: 'standard',
          filter: ['lowercase', 'arabic_normalization', 'persian_normalization', 'fa_stop', 'fa_stem'],
        },
        en_text: {
          type: 'custom',
          tokenizer: 'standard',
          filter: ['lowercase', 'asciifolding', 'en_stop', 'en_stem'],
        },
        // No Armenian stemmer exists in OpenSearch; lowercase + folding is the honest baseline.
        hy_text: {
          type: 'custom',
          tokenizer: 'standard',
          filter: ['lowercase', 'asciifolding'],
        },
      },
    },
  },
  mappings: {
    properties: {
      jobId: { type: 'keyword' },
      status: { type: 'keyword' },
      city: { type: 'keyword' },
      employmentType: { type: 'keyword' },
      salaryMin: { type: 'long' },
      salaryMax: { type: 'long' },
      skillIds: { type: 'keyword' },
      publishedAt: { type: 'date' },
      title_fa: { type: 'text', analyzer: 'fa_text' },
      description_fa: { type: 'text', analyzer: 'fa_text' },
      title_en: { type: 'text', analyzer: 'en_text' },
      description_en: { type: 'text', analyzer: 'en_text' },
      title_hy: { type: 'text', analyzer: 'hy_text' },
      description_hy: { type: 'text', analyzer: 'hy_text' },
      embedding: {
        type: 'knn_vector',
        dimension: EMBEDDING_DIM,
        method: { name: 'hnsw', engine: 'lucene', space_type: 'cosinesimil' },
      },
    },
  },
  aliases: { [JOBS_ALIAS]: {} },
};

/** min-max normalize each leg, then weighted mean (BM25 0.6 / kNN 0.4). */
export const jobsPipelineBody = {
  description: 'JOB1838 jobs hybrid: BM25 + kNN, min-max normalized',
  phase_results_processors: [
    {
      'normalization-processor': {
        normalization: { technique: 'min_max' },
        combination: { technique: 'arithmetic_mean', parameters: { weights: [0.6, 0.4] } },
      },
    },
  ],
};

export interface JobSearchDoc {
  jobId: string;
  status: string;
  city: string;
  employmentType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  skillIds: string[];
  publishedAt: string | null;
  title_fa: string;
  description_fa: string;
  title_en: string;
  description_en: string;
  title_hy: string;
  description_hy: string;
  embedding: number[];
}

function filterClauses(filters: JobFilterQuery): object[] {
  const must: object[] = [{ term: { status: 'OPEN' } }];
  if (filters.city) must.push({ term: { city: filters.city } });
  if (filters.employmentType) must.push({ term: { employmentType: filters.employmentType } });
  if (filters.salaryMin !== undefined) must.push({ range: { salaryMax: { gte: filters.salaryMin } } });
  if (filters.skillId) must.push({ term: { skillIds: filters.skillId } });
  return must;
}

/** BM25 leg: boost the requester's locale, keep cross-locale recall at lower weight. */
export function bm25Query(q: string, locale: JobFilterQuery['locale'], filters: JobFilterQuery): object {
  const locales = ['fa', 'en', 'hy'] as const;
  const fields = locales.flatMap((l) =>
    l === locale
      ? [`title_${l}^3`, `description_${l}`]
      : [`title_${l}^1.5`, `description_${l}^0.5`],
  );
  return {
    bool: {
      must: [{ multi_match: { query: q, type: 'best_fields', fields } }],
      filter: filterClauses(filters),
    },
  };
}

export function knnQuery(vector: number[], filters: JobFilterQuery, k = 50): object {
  return {
    knn: {
      embedding: {
        vector,
        k,
        filter: { bool: { must: filterClauses(filters) } },
      },
    },
  };
}

export function hybridQuery(q: string, vector: number[], filters: JobFilterQuery): object {
  return { hybrid: { queries: [bm25Query(q, filters.locale, filters), knnQuery(vector, filters)] } };
}

export function searchBody(q: string, vector: number[], filters: JobFilterQuery): object {
  return {
    from: (filters.page - 1) * filters.pageSize,
    size: filters.pageSize,
    track_total_hits: true,
    query: hybridQuery(q, vector, filters),
    _source: ['jobId'],
  };
}