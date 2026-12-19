import { z } from 'zod';
import { LOCALES } from './enums.js';
import { isoDateTime, uuid } from './common.js';

export const userProfile = z.object({
  id: uuid,
  userId: uuid,
  fullName: z.string(),
  headline: z.string().max(200).nullable(),
  city: z.string().max(80).nullable(),
  locale: z.enum(LOCALES),
  about: z.string().max(4000).nullable(),
  createdAt: isoDateTime,
});
export type UserProfile = z.infer<typeof userProfile>;

export const updateProfileInput = z.object({
  fullName: z.string().min(2).max(120).optional(),
  headline: z.string().max(200).nullable().optional(),
  city: z.string().max(80).nullable().optional(),
  about: z.string().max(4000).nullable().optional(),
  locale: z.enum(LOCALES).optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileInput>;

export const skillClaim = z.object({
  skillId: uuid,
  name: z.string(),
  /** WATCHED/COMPLETED/VERIFIED — never conflated (D: 3-state rule). */
  state: z.enum(['WATCHED', 'COMPLETED', 'VERIFIED']),
  verifiedBy: z.enum(['EXAM', 'PROJECT', 'INSTRUCTOR', 'EMPLOYER']).nullable(),
  verifiedAt: isoDateTime.nullable(),
});
export type SkillClaim = z.infer<typeof skillClaim>;
