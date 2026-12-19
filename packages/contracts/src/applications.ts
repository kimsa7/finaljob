import { z } from 'zod';
import { APPLICATION_STATUSES, APPLICATION_TRANSITIONS } from './enums.js';
import type { ApplicationStatus } from './enums.js';
import { isoDateTime, uuid } from './common.js';

export const applyInput = z.object({
  jobId: uuid,
  resumeId: uuid,
  coverNote: z.string().max(2000).nullable().default(null),
});
export type ApplyInput = z.infer<typeof applyInput>;

export const applicationStatusEvent = z.object({
  status: z.enum(APPLICATION_STATUSES),
  note: z.string().max(1000).nullable(),
  changedBy: uuid,
  at: isoDateTime,
});

export const application = z.object({
  id: uuid,
  jobId: uuid,
  candidateId: uuid,
  resumeId: uuid,
  status: z.enum(APPLICATION_STATUSES),
  coverNote: z.string().nullable(),
  history: z.array(applicationStatusEvent),
  createdAt: isoDateTime,
});
export type Application = z.infer<typeof application>;

export const transitionInput = z.object({
  to: z.enum(APPLICATION_STATUSES),
  note: z.string().max(1000).nullable().default(null),
});
export type TransitionInput = z.infer<typeof transitionInput>;

export function canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return APPLICATION_TRANSITIONS[from].includes(to);
}
