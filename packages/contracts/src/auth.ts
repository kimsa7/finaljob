import { z } from 'zod';
import { LOCALES, ROLES } from './enums.js';

export const email = z.email().max(254);
/** Iranian mobile (09xxxxxxxxx / +989xxxxxxxxx) or generic E.164. */
export const phone = z
  .string()
  .regex(/^(\+98|0)?9\d{9}$|^\+[1-9]\d{7,14}$/, 'INVALID_PHONE');

export const password = z
  .string()
  .min(10, 'PASSWORD_TOO_SHORT')
  .max(128)
  .regex(/[a-zA-Z]/, 'PASSWORD_NEEDS_LETTER')
  .regex(/\d/, 'PASSWORD_NEEDS_DIGIT');

export const registerInput = z
  .object({
    email: email.optional(),
    phone: phone.optional(),
    password,
    fullName: z.string().min(2).max(120),
    locale: z.enum(LOCALES).default('fa'),
    /** Self-service registration only; staff roles are provisioned by admins. */
    intent: z.enum(['CANDIDATE', 'EMPLOYER', 'STUDENT', 'INSTRUCTOR']),
  })
  .refine((v) => v.email || v.phone, { message: 'EMAIL_OR_PHONE_REQUIRED' });
export type RegisterInput = z.infer<typeof registerInput>;

export const loginInput = z.object({
  identifier: z.string().min(3).max(254),
  password: z.string().min(1).max(128),
  totp: z.string().length(6).optional(),
});
export type LoginInput = z.infer<typeof loginInput>;

export const refreshInput = z.object({ refreshToken: z.string().min(20) });
export type RefreshInput = z.infer<typeof refreshInput>;

export const mfaEnrollResponse = z.object({
  otpauthUrl: z.string(),
  secret: z.string(),
});
export const mfaVerifyInput = z.object({ totp: z.string().length(6) });

export const authTokens = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int().positive(),
});
export type AuthTokens = z.infer<typeof authTokens>;

export const sessionUser = z.object({
  id: z.uuid(),
  fullName: z.string(),
  locale: z.enum(LOCALES),
  roles: z.array(z.enum(ROLES)).min(1),
  branchId: z.uuid().nullable(),
  mfaEnabled: z.boolean(),
});
export type SessionUser = z.infer<typeof sessionUser>;

export const authResponse = z.object({
  user: sessionUser,
  tokens: authTokens,
});
export type AuthResponse = z.infer<typeof authResponse>;

/** Returned when an MFA-required account logs in without a TOTP code. */
export const mfaChallenge = z.object({ mfaRequired: z.literal(true) });
