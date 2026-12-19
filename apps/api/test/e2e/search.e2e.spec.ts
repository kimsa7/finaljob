/**
 * Hybrid search acceptance â€” runs against the real OpenSearch cluster
 * (infra/docker-compose.yml). Skips when the cluster is unreachable so local
 * unit-only workflows stay green; CI provisions the service container.
 */
import { describe, expect, test } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { SearchService } from '../../src/search/search.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

describe('Hybrid search (e2e)', () => {
  let app: INestApplication;
  let search: SearchService;
  let http: ReturnType<typeof request>;

  const employer = {
    email: `search_employer_${Date.now()}@test.local`,
    password: 'Passw0rd123',
    fullName: 'Ú©Ø§Ø±ÙØ±Ù…Ø§ÛŒ Ø¬Ø³ØªØ¬Ùˆ',
    intent: 'EMPLOYER',
  };
  let token = '';
  let faJobId = '';
  let enJobId = '';
  let hyJobId = '';
  let draftJobId = '';

  test.beforeAll(async ({ skip }) => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    search = app.get(SearchService);
    http = request(app.getHttpServer());

    if (!search.isReady()) {
      skip(); // OpenSearch not running locally â€” CI always provisions it.
      return;
    }

    const reg = await http.post('/api/v1/auth/register').send(employer).expect(201);
    token = reg.body.tokens.accessToken;

    const create = async (body: Record<string, unknown>): Promise<string> => {
      const res = await http
        .post('/api/v1/jobs')
        .set('Authorization', `Bearer ${token}`)
        .send(body)
        .expect(201);
      return res.body.id as string;
    };
    const publish = (id: string) =>
      http.post(`/api/v1/jobs/${id}/publish`).set('Authorization', `Bearer ${token}`).expect(201);

    faJobId = await create({
      title: 'Ù…Ø¯ÛŒØ± ÙØ±ÙˆØ´ Ùˆ ØªÙˆØ³Ø¹Ù‡ Ø¨Ø§Ø²Ø§Ø± Ù…Ù†Ø·Ù‚Ù‡',
      description: 'Ù…Ø¯ÛŒØ±ÛŒØª ØªÛŒÙ… ÙØ±ÙˆØ´ØŒ ØªØ¯ÙˆÛŒÙ† Ø§Ø³ØªØ±Ø§ØªÚ˜ÛŒ Ø¨Ø§Ø²Ø§Ø± Ùˆ ØªÙˆØ³Ø¹Ù‡ Ø´Ø¨Ú©Ù‡ ÙØ±ÙˆØ´Ù†Ø¯Ú¯Ø§Ù† Ø¯Ø± Ù…Ù†Ø·Ù‚Ù‡. Ø­Ø¯Ø§Ù‚Ù„ Ø³Ù‡ Ø³Ø§Ù„ Ø³Ø§Ø¨Ù‚Ù‡ Ù…Ø¯ÛŒØ±ÛŒØª ÙØ±ÙˆØ´ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',
      city: 'ØªÙ‡Ø±Ø§Ù†',
      employmentType: 'FULL_TIME',
      salaryMin: 40_000_000,
      salaryMax: 60_000_000,
    });
    enJobId = await create({
      title: 'Regional Sales Manager',
      description: 'Lead the regional sales team, develop market strategy and grow the distributor network. Minimum three years of sales management experience required.',
      city: 'Tehran',
      employmentType: 'FULL_TIME',
      salaryMin: 40_000_000,
      salaryMax: 60_000_000,
    });
    hyJobId = await create({
      title: 'ÕÕ¡Ö€Õ¡Õ®Õ¡Õ·Ö€Õ»Õ¡Õ¶Õ¡ÕµÕ«Õ¶ Õ¾Õ¡Õ³Õ¡Õ¼Ö„Õ« Õ´Õ¥Õ¶Õ¥Õ»Õ¥Ö€',
      description: 'ÕŽÕ¡Õ³Õ¡Õ¼Ö„Õ« Õ©Õ«Õ´Õ« Õ¯Õ¡Õ¼Õ¡Õ¾Õ¡Ö€Õ¸Ö‚Õ´, Õ·Õ¸Ö‚Õ¯Õ¡ÕµÕ« Õ¼Õ¡Õ¦Õ´Õ¡Õ¾Õ¡Ö€Õ¸Ö‚Õ©ÕµÕ¡Õ¶ Õ´Õ·Õ¡Õ¯Õ¸Ö‚Õ´ Ö‡ Õ¤Õ«Õ¬Õ¥Ö€Õ¡ÕµÕ«Õ¶ ÖÕ¡Õ¶ÖÕ« Õ¦Õ¡Ö€Õ£Õ¡ÖÕ¸Ö‚Õ´Ö‰ ÕŽÕ¡Õ³Õ¡Õ¼Ö„Õ« Õ¯Õ¡Õ¼Õ¡Õ¾Õ¡Ö€Õ´Õ¡Õ¶ Õ¡Õ¼Õ¶Õ¾Õ¡Õ¦Õ¶ Õ¥Ö€Õ¥Ö„ Õ¿Õ¡Ö€Õ¾Õ¡ ÖƒÕ¸Ö€Õ±Ö‰',
      city: 'ÔµÖ€Ö‡Õ¡Õ¶',
      employmentType: 'FULL_TIME',
      salaryMin: 40_000_000,
      salaryMax: 60_000_000,
    });
    draftJobId = await create({
      title: 'Ø­Ø³Ø§Ø¨Ø¯Ø§Ø± Ø§Ø±Ø´Ø¯ Ø§Ù…ÙˆØ± Ù…Ø§Ù„ÛŒ',
      description: 'Ù†Ø¸Ø§Ø±Øª Ø¨Ø± Ú¯Ø²Ø§Ø±Ø´â€ŒÙ‡Ø§ÛŒ Ù…Ø§Ù„ÛŒ Ùˆ Ø­Ø³Ø§Ø¨Ø±Ø³ÛŒ Ø¯Ø§Ø®Ù„ÛŒ Ø´Ø±Ú©Øª. Ø­Ø¯Ø§Ù‚Ù„ Ù¾Ù†Ø¬ Ø³Ø§Ù„ Ø³Ø§Ø¨Ù‚Ù‡ Ø­Ø³Ø§Ø¨Ø¯Ø§Ø±ÛŒ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',
      city: 'ØªÙ‡Ø±Ø§Ù†',
      employmentType: 'FULL_TIME',
    });

    await publish(faJobId);
    await publish(enJobId);
    await publish(hyJobId);

    // Indexing is fire-and-forget in the API; wait until each job is actually
    // searchable before asserting on ranking.
    const waitIndexed = async (id: string, q: string, locale: string): Promise<void> => {
      for (let i = 0; i < 40; i++) {
        const res = await http
          .get(`/api/v1/jobs?q=${encodeURIComponent(q)}&locale=${locale}&pageSize=50`)
          .expect(200);
        if (res.body.items.some((j: { id: string }) => j.id === id)) return;
        await new Promise((r) => setTimeout(r, 250));
      }
      throw new Error(`job ${id} was not indexed within 10s`);
    };
    await waitIndexed(faJobId, 'مدیر فروش و توسعه بازار منطقه', 'fa');
    await waitIndexed(enJobId, 'Regional Sales Manager', 'en');
    await waitIndexed(hyJobId, 'Տարածաշրջանային վաճառքի մենեջեր', 'hy');
  }, 90_000);

  test.afterAll(async () => {
    const ids = [faJobId, enJobId, hyJobId, draftJobId].filter(Boolean);
    if (search?.isReady()) {
      await Promise.all(ids.map((id) => search.removeJob(id).catch(() => undefined)));
    }
    // Delete the DB rows too — otherwise the next boot's reindex resurrects
    // identical-content duplicates and ranking assertions become coin flips.
    if (app && ids.length > 0) {
      const prisma = app.get(PrismaService);
      await prisma.job.deleteMany({ where: { id: { in: ids } } }).catch(() => undefined);
    }
    await app?.close();
  });

  const get = (qs: string) => http.get(`/api/v1/jobs?${qs}`).expect(200);

  test('Persian query ranks the Persian job first (BM25 fa analyzer + stemming)', async () => {
    const res = await get(`q=${encodeURIComponent('Ù…Ø¯ÛŒØ± ÙØ±ÙˆØ´ Ùˆ ØªÙˆØ³Ø¹Ù‡ Ø¨Ø§Ø²Ø§Ø±')}&locale=fa`);
    expect(res.body.items[0].id).toBe(faJobId);
  });

  test('English query ranks the English job first (english stemmer)', async () => {
    const res = await get(`q=${encodeURIComponent('Regional Sales Manager')}&locale=en`);
    expect(res.body.items[0].id).toBe(enJobId);
  });

  test('Armenian query ranks the Armenian job first (lowercase folding)', async () => {
    const res = await get(`q=${encodeURIComponent('ÕŽÔ±ÕƒÔ±ÕŒÕ”Ô» Õ„ÔµÕ†ÔµÕ‹ÔµÕ')}&locale=hy`);
    expect(res.body.items[0].id).toBe(hyJobId);
  });

  test('cross-locale recall: an English term finds the English job from a fa session', async () => {
    const res = await get('q=sales&locale=fa');
    const ids = res.body.items.map((j: { id: string }) => j.id);
    expect(ids).toContain(enJobId);
  });

  test('filters apply to both hybrid legs (city)', async () => {
    const res = await get(`q=${encodeURIComponent('Ù…Ø¯ÛŒØ±')}&locale=fa&city=${encodeURIComponent('ØªÙ‡Ø±Ø§Ù†')}`);
    expect(res.body.items.length).toBeGreaterThan(0);
    for (const job of res.body.items) expect(job.city).toBe('ØªÙ‡Ø±Ø§Ù†');
    const ids = res.body.items.map((j: { id: string }) => j.id);
    expect(ids).not.toContain(hyJobId);
  });

  test('draft jobs are never searchable', async () => {
    const res = await get(`q=${encodeURIComponent('Ø­Ø³Ø§Ø¨Ø¯Ø§Ø± Ø§Ø±Ø´Ø¯ Ø§Ù…ÙˆØ± Ù…Ø§Ù„ÛŒ')}&locale=fa`);
    const ids = res.body.items.map((j: { id: string }) => j.id);
    expect(ids).not.toContain(draftJobId);
  });

  test('the hybrid pipeline and knn index are live on the cluster', async () => {
    const pipeline = await fetch('http://localhost:9200/_search/pipeline/jobs-hybrid');
    expect(pipeline.status).toBe(200);
    const settings = (await (await fetch('http://localhost:9200/jobs_v1/_settings')).json()) as Record<
      string,
      { settings: { index: { knn?: string } } }
    >;
    expect(settings['jobs_v1']?.settings.index.knn).toBe('true');
  });
});