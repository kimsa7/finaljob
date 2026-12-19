import { z } from 'zod';

export const uuid = z.uuid();
export type Uuid = z.infer<typeof uuid>;

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuery>;

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Stable machine-readable error codes; UI maps them to fa/en/hy messages. */
export const ERROR_CODES = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'MFA_REQUIRED',
  'MFA_INVALID',
  'CONSENT_REQUIRED',
  'INVALID_TRANSITION',
  'SPLIT_INVALID',
  'INTERNAL',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorBody {
  error: { code: ErrorCode; message: string; details?: unknown };
}

export const isoDateTime = z.iso.datetime({ offset: true });
