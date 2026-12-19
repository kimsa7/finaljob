import { z } from 'zod';
import { isoDateTime, uuid } from './common.js';

export const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'REMOTE'] as const;
export const JOB_STATUSES = ['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'] as const;

export const jobCreateInput = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(20).max(20000),
  city: z.string().min(2).max(80),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  salaryMin: z.number().int().nonnegative().nullable().default(null),
  salaryMax: z.number().int().nonnegative().nullable().default(null),
  currency: z.enum(['IRR', 'USD', 'AMD']).default('IRR'),
  skillIds: z.array(uuid).max(30).default([]),
  /** Protected attributes are never collected as job requirements (NIST guardrail). */
});
export type JobCreateInput = z.infer<typeof jobCreateInput>;

export const job = z.object({
  id: uuid,
  employerId: uuid,
  organizationName: z.string(),
  title: z.string(),
  description: z.string(),
  city: z.string(),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  salaryMin: z.number().int().nullable(),
  salaryMax: z.number().int().nullable(),
  currency: z.enum(['IRR', 'USD', 'AMD']),
  status: z.enum(JOB_STATUSES),
  skills: z.array(z.object({ id: uuid, name: z.string() })),
  publishedAt: isoDateTime.nullable(),
  createdAt: isoDateTime,
});
export type Job = z.infer<typeof job>;

export const APP_LOCALES = ['fa', 'en', 'hy'] as const;
export type AppLocale = (typeof APP_LOCALES)[number];

export const jobFilterQuery = z.object({
  q: z.string().max(120).optional(),
  /** Boosts the matching language fields in hybrid search (BM25 leg). */
  locale: z.enum(APP_LOCALES).default('fa'),
  city: z.string().max(80).optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  salaryMin: z.coerce.number().int().nonnegative().optional(),
  skillId: uuid.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type JobFilterQuery = z.infer<typeof jobFilterQuery>;
