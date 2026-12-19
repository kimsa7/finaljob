import { z } from 'zod';
import { isoDateTime, uuid } from './common.js';
import { CONSENT_TYPES, LOCALES } from './enums.js';

/** Localized string bundle — every user-facing instrument string ships in fa/en/hy. */
export const localizedText = z.object({
  fa: z.string().min(1),
  en: z.string().min(1),
  hy: z.string().min(1),
});
export type LocalizedText = z.infer<typeof localizedText>;

export const COUNSELING_STATUSES = ['REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED'] as const;
export type CounselingStatus = (typeof COUNSELING_STATUSES)[number];

export const ATTEMPT_STATES = ['IN_PROGRESS', 'COMPLETED', 'REVIEWED'] as const;
export type AttemptState = (typeof ATTEMPT_STATES)[number];

/* ---------------- Instrument catalog ---------------- */

export const instrumentItem = z.object({
  id: z.string().min(1).max(16),
  text: localizedText,
});
export type InstrumentItem = z.infer<typeof instrumentItem>;

export const instrumentScale = z.object({
  key: z.string().min(1).max(8),
  label: localizedText,
  items: z.array(z.string().min(1)).min(1),
  reverse: z.array(z.string().min(1)).default([]),
  /** RIASEC only: career-family suggestion for a dominant scale. */
  careers: localizedText.optional(),
});
export type InstrumentScale = z.infer<typeof instrumentScale>;

export const likertConfig = z.object({
  min: z.literal(1),
  max: z.literal(5),
  labels: z.object({
    fa: z.array(z.string()).length(5),
    en: z.array(z.string()).length(5),
    hy: z.array(z.string()).length(5),
  }),
});
export type LikertConfig = z.infer<typeof likertConfig>;

export const instrumentDefinition = z.object({
  version: z.number().int().min(1),
  output: z.enum(['holland', 'bigfive']),
  likert: likertConfig,
  disclaimer: localizedText,
  items: z.array(instrumentItem).min(5).max(120),
  scales: z.array(instrumentScale).min(2).max(10),
});
export type InstrumentDefinition = z.infer<typeof instrumentDefinition>;

/** Public catalog entry — no confidential data. */
export const instrumentSummary = z.object({
  id: uuid,
  kind: z.string(),
  title: z.string(),
  description: localizedText,
  estimatedMinutes: z.number().int().min(1),
  version: z.number().int().min(1),
  itemCount: z.number().int().min(1),
});
export type InstrumentSummary = z.infer<typeof instrumentSummary>;

/** Full instrument for the take flow (items + scales + disclaimer). */
export const instrumentDetail = instrumentSummary.extend({
  definition: instrumentDefinition,
});
export type InstrumentDetail = z.infer<typeof instrumentDetail>;

/* ---------------- Attempts & scoring ---------------- */

export const likertAnswer = z.object({
  itemId: z.string().min(1).max(16),
  value: z.number().int().min(1).max(5),
});
export type LikertAnswer = z.infer<typeof likertAnswer>;

export const attemptStartInput = z.object({
  assessmentId: uuid,
});
export type AttemptStartInput = z.infer<typeof attemptStartInput>;

export const attemptSubmitInput = z.object({
  answers: z.array(likertAnswer).min(5).max(120),
});
export type AttemptSubmitInput = z.infer<typeof attemptSubmitInput>;

export const SCALE_BANDS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type ScaleBand = (typeof SCALE_BANDS)[number];

export const scaleScore = z.object({
  key: z.string(),
  label: localizedText,
  /** 0–100, deterministic: (mean − 1) / 4 × 100, reverse-keyed items flipped. */
  score: z.number().min(0).max(100),
  band: z.enum(SCALE_BANDS),
});
export type ScaleScore = z.infer<typeof scaleScore>;

/** Computed result payload stored on AssessmentResult.payload. */
export const assessmentResultPayload = z.object({
  instrumentKind: z.string(),
  instrumentVersion: z.number().int().min(1),
  output: z.enum(['holland', 'bigfive']),
  scales: z.array(scaleScore),
  /** Holland top-3 code, e.g. "ESA" (RIASEC only). */
  hollandCode: z.string().length(3).optional(),
  careerSuggestions: z.array(localizedText).optional(),
  disclaimer: localizedText,
  computedAt: isoDateTime,
  /** Specialist review — present only after human sign-off (PRD oversight rule). */
  review: z
    .object({
      report: z.string().min(1),
      recommendations: z.string().min(1),
      reviewerName: z.string().min(1),
      reviewedAt: isoDateTime,
    })
    .optional(),
});
export type AssessmentResultPayload = z.infer<typeof assessmentResultPayload>;

export const attemptSummary = z.object({
  id: uuid,
  assessmentId: uuid,
  instrumentKind: z.string(),
  instrumentTitle: z.string(),
  state: z.enum(ATTEMPT_STATES),
  startedAt: isoDateTime,
  completedAt: isoDateTime.nullable(),
  reviewedAt: isoDateTime.nullable(),
});
export type AttemptSummary = z.infer<typeof attemptSummary>;

export const attemptDetail = attemptSummary.extend({
  result: assessmentResultPayload.nullable(),
});
export type AttemptDetail = z.infer<typeof attemptDetail>;

/** Specialist sign-off (acceptance scenario 3). */
export const reviewInput = z.object({
  report: z.string().min(20).max(8000),
  recommendations: z.string().min(10).max(4000),
});
export type ReviewInput = z.infer<typeof reviewInput>;

/* ---------------- Consent ---------------- */

export const consentGrantInput = z.object({
  type: z.enum(CONSENT_TYPES),
});
export type ConsentGrantInput = z.infer<typeof consentGrantInput>;

export const consentRecord = z.object({
  id: uuid,
  type: z.enum(CONSENT_TYPES),
  grantedAt: isoDateTime,
  revokedAt: isoDateTime.nullable(),
});
export type ConsentRecord = z.infer<typeof consentRecord>;

/* ---------------- Counseling ---------------- */

export const counselingRequestInput = z.object({
  topic: z.string().min(3).max(500).optional(),
});
export type CounselingRequestInput = z.infer<typeof counselingRequestInput>;

export const counselingScheduleInput = z.object({
  scheduledAt: isoDateTime,
});
export type CounselingScheduleInput = z.infer<typeof counselingScheduleInput>;

export const counselingCompleteInput = z.object({
  /** Candidate-visible outcome summary. */
  summary: z.string().min(10).max(4000),
  /** Confidential specialist notes — never returned to the candidate. */
  notes: z.string().max(8000).optional(),
});
export type CounselingCompleteInput = z.infer<typeof counselingCompleteInput>;

export const counselingSession = z.object({
  id: uuid,
  candidateId: uuid,
  candidateName: z.string().nullable(),
  specialistId: uuid.nullable(),
  specialistName: z.string().nullable(),
  status: z.enum(COUNSELING_STATUSES),
  topic: z.string().nullable(),
  /** Present only for staff/assigned specialist; null in candidate views. */
  notes: z.string().nullable(),
  summary: z.string().nullable(),
  requestedAt: isoDateTime,
  scheduledAt: isoDateTime.nullable(),
  completedAt: isoDateTime.nullable(),
});
export type CounselingSession = z.infer<typeof counselingSession>;

export const localeQuery = z.object({
  locale: z.enum(LOCALES).default('fa'),
});
export type LocaleQuery = z.infer<typeof localeQuery>;