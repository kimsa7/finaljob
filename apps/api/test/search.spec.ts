import { describe, expect, it } from 'vitest';
import { EMBEDDING_DIM, cosine, embed, normalizeForEmbedding, tokenize } from '../src/search/embedding.js';
import { bm25Query, hybridQuery, jobsIndexBody, jobsPipelineBody, searchBody } from '../src/search/search-query.js';
import { jobFilterQuery } from '@job1838/contracts';

describe('embedding stub', () => {
  it('is deterministic and L2-normalized', () => {
    const a = embed('مدیر فروش با سابقه');
    const b = embed('مدیر فروش با سابقه');
    expect(a).toEqual(b);
    expect(a).toHaveLength(EMBEDDING_DIM);
    const norm = Math.sqrt(a.reduce((s, v) => s + v * v, 0));
    expect(norm).toBeCloseTo(1, 5);
  });

  it('normalizes Arabic/Persian script variants and ZWNJ', () => {
    expect(normalizeForEmbedding('مدير فروش')).toBe(normalizeForEmbedding('مدیر فروش'));
    expect(tokenize('سابقه‌ی کار')).toEqual(tokenize('سابقه ی کار'));
    expect(embed('مدير فروش')).toEqual(embed('مدیر فروش'));
  });

  it('ranks shared vocabulary closer than unrelated text', () => {
    const query = embed('مدیر فروش');
    const similar = embed('مدیر فروش و توسعه بازار');
    const unrelated = embed('حسابدار ارشد امور مالی');
    expect(cosine(query, similar)).toBeGreaterThan(cosine(query, unrelated));
  });

  it('returns a zero vector for empty input', () => {
    expect(embed('')).toEqual(new Array(EMBEDDING_DIM).fill(0));
    expect(embed('۱۲۳ !!!')).toEqual(new Array(EMBEDDING_DIM).fill(0));
  });
});

describe('hybrid query builder', () => {
  const filters = jobFilterQuery.parse({ q: 'فروش', locale: 'fa', city: 'تهران', salaryMin: 1000 });

  it('boosts the requester locale and keeps cross-locale fields', () => {
    const q = bm25Query('فروش', 'fa', filters) as {
      bool: { must: { multi_match: { fields: string[] } }[]; filter: object[] };
    };
    const fields = q.bool.must[0]!.multi_match.fields;
    expect(fields).toContain('title_fa^3');
    expect(fields).toContain('title_en^1.5');
    expect(fields).toContain('title_hy^1.5');
    expect(q.bool.filter).toEqual(
      expect.arrayContaining([
        { term: { status: 'OPEN' } },
        { term: { city: 'تهران' } },
        { range: { salaryMax: { gte: 1000 } } },
      ]),
    );
  });

  it('applies the same filters to the kNN leg', () => {
    const q = hybridQuery('فروش', embed('فروش'), filters) as {
      hybrid: { queries: [unknown, { knn: { embedding: { filter: { bool: { must: object[] } } } } }] };
    };
    const knnFilter = q.hybrid.queries[1].knn.embedding.filter.bool.must;
    expect(knnFilter).toEqual(expect.arrayContaining([{ term: { status: 'OPEN' } }, { term: { city: 'تهران' } }]));
  });

  it('paginates and tracks totals', () => {
    const body = searchBody('فروش', embed('فروش'), jobFilterQuery.parse({ q: 'فروش', page: 3, pageSize: 10 })) as {
      from: number;
      size: number;
      track_total_hits: boolean;
    };
    expect(body.from).toBe(20);
    expect(body.size).toBe(10);
    expect(body.track_total_hits).toBe(true);
  });

  it('index defines fa/en/hy analyzers and a 256-dim lucene knn field', () => {
    const analyzers = jobsIndexBody.settings.analysis.analyzer;
    expect(Object.keys(analyzers).sort()).toEqual(['en_text', 'fa_text', 'hy_text']);
    const knn = jobsIndexBody.mappings.properties.embedding;
    expect(knn.type).toBe('knn_vector');
    expect(knn.dimension).toBe(EMBEDDING_DIM);
    expect(knn.method).toMatchObject({ name: 'hnsw', engine: 'lucene', space_type: 'cosinesimil' });
    expect(jobsIndexBody.settings.index.knn).toBe(true);
  });

  it('pipeline normalizes min-max and combines 0.6/0.4', () => {
    const proc = jobsPipelineBody.phase_results_processors[0]!['normalization-processor'];
    expect(proc.normalization.technique).toBe('min_max');
    expect(proc.combination.parameters.weights).toEqual([0.6, 0.4]);
  });
});