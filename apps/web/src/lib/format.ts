import type { AppLocale } from '@/i18n/routing';

/** fa renders Jalali (persian calendar) with Persian digits; en/hy use Gregorian. */
const INTL_TAGS: Record<AppLocale, string> = {
  fa: 'fa-IR-u-ca-persian',
  en: 'en-US-u-ca-gregory',
  hy: 'hy-AM-u-ca-gregory',
};

export function formatDate(
  iso: string,
  locale: AppLocale,
  opts: Intl.DateTimeFormatOptions = {},
): string {
  return new Intl.DateTimeFormat(INTL_TAGS[locale], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
    ...opts,
  }).format(new Date(iso));
}

export function formatNumber(value: number, locale: AppLocale): string {
  return new Intl.NumberFormat(INTL_TAGS[locale]).format(value);
}

export type Currency = 'IRR' | 'USD' | 'AMD';

export function formatMoney(amount: number, currency: Currency, locale: AppLocale): string {
  return new Intl.NumberFormat(INTL_TAGS[locale], {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Salary range for job cards; null when the employer chose "negotiable". */
export function formatSalaryRange(
  min: number | null,
  max: number | null,
  currency: Currency,
  locale: AppLocale,
): string | null {
  if (min !== null && max !== null) {
    return `${formatMoney(min, currency, locale)} – ${formatMoney(max, currency, locale)}`;
  }
  if (min !== null) return `≥ ${formatMoney(min, currency, locale)}`;
  if (max !== null) return `≤ ${formatMoney(max, currency, locale)}`;
  return null;
}