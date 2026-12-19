export const LOCALES = ['fa', 'en', 'hy'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fa';
export const RTL_LOCALES: readonly Locale[] = ['fa'];

/** 14 RBAC roles — PRD §6.5 (12) + Specialist + Candidate. */
export const ROLES = [
  'SUPER_ADMIN',
  'DEPARTMENT_ADMIN',
  'HR',
  'EMPLOYER',
  'LEGAL_CONSULTANT',
  'SPECIALIST',
  'PSYCHOLOGIST',
  'INSTRUCTOR',
  'STUDENT',
  'CANDIDATE',
  'PROJECT_CONSULTANT',
  'FRANCHISE_MANAGER',
  'FINANCE_MANAGER',
  'SUPPORT_AGENT',
] as const;
export type Role = (typeof ROLES)[number];

/** Roles that require TOTP MFA. */
export const MFA_REQUIRED_ROLES: readonly Role[] = [
  'SUPER_ADMIN',
  'DEPARTMENT_ADMIN',
  'FINANCE_MANAGER',
];

/** 5 launch departments; schema is N-department capable (D1). */
export const DEPARTMENT_SLUGS = [
  'industry-relations',
  'talent-assessment',
  'consulting-market-dev',
  'legal-hr-od',
  'academy',
] as const;
export type DepartmentSlug = (typeof DEPARTMENT_SLUGS)[number];

/** Critical domain rule: watching ≠ completion ≠ verified mastery. */
export const SKILL_STATES = ['WATCHED', 'COMPLETED', 'VERIFIED'] as const;
export type SkillState = (typeof SKILL_STATES)[number];

export const APPLICATION_STATUSES = [
  'SUBMITTED',
  'SCREENING',
  'REFERRED',
  'INTERVIEW',
  'OFFER',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** Allowed ATS transitions (employer pipeline + candidate withdrawal). */
export const APPLICATION_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  SUBMITTED: ['SCREENING', 'REJECTED', 'WITHDRAWN'],
  SCREENING: ['REFERRED', 'INTERVIEW', 'REJECTED', 'WITHDRAWN'],
  REFERRED: ['INTERVIEW', 'REJECTED', 'WITHDRAWN'],
  INTERVIEW: ['OFFER', 'REJECTED', 'WITHDRAWN'],
  OFFER: ['HIRED', 'REJECTED', 'WITHDRAWN'],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export const CONSENT_TYPES = [
  'PSYCHOMETRIC_TESTING',
  'PSYCH_RESULTS_SHARING',
  'MARKETING_PERSONALIZATION',
  'DATA_PROCESSING',
] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SPLIT_PARTIES = [
  'INSTRUCTOR',
  'PSYCHOLOGIST',
  'CONSULTANT',
  'FRANCHISE',
  'HQ',
] as const;
export type SplitParty = (typeof SPLIT_PARTIES)[number];

export const RETENTION_CHECKPOINTS_DAYS = [30, 90, 180] as const;
