import { z } from 'zod';
import { isoDateTime, uuid } from './common.js';

export const resumeSection = z.object({
  kind: z.enum(['EXPERIENCE', 'EDUCATION', 'SKILL', 'CERTIFICATE', 'PROJECT', 'LANGUAGE']),
  title: z.string().min(1).max(200),
  organization: z.string().max(200).nullable().default(null),
  startDate: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/).nullable().default(null),
  endDate: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/).nullable().default(null),
  description: z.string().max(4000).nullable().default(null),
});
export type ResumeSection = z.infer<typeof resumeSection>;

/** Multi-version resumes: each candidate owns several named versions. */
export const resumeCreateInput = z.object({
  name: z.string().min(1).max(120),
  headline: z.string().max(200).nullable().default(null),
  sections: z.array(resumeSection).max(100).default([]),
  isDefault: z.boolean().default(false),
});
export type ResumeCreateInput = z.infer<typeof resumeCreateInput>;

export const resumeUpdateInput = resumeCreateInput.partial();
export type ResumeUpdateInput = z.infer<typeof resumeUpdateInput>;

export const resume = z.object({
  id: uuid,
  candidateId: uuid,
  name: z.string(),
  headline: z.string().nullable(),
  sections: z.array(resumeSection),
  isDefault: z.boolean(),
  version: z.number().int().positive(),
  updatedAt: isoDateTime,
});
export type Resume = z.infer<typeof resume>;
