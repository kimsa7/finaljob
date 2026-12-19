import { defineRouting } from 'next-intl/routing';

/** Persian-first: fa is the default locale and RTL; en/hy are LTR. */
export const routing = defineRouting({
  locales: ['fa', 'en', 'hy'],
  defaultLocale: 'fa',
  localePrefix: 'always',
});

export type AppLocale = (typeof routing.locales)[number];

export const LOCALE_DIR: Record<AppLocale, 'rtl' | 'ltr'> = {
  fa: 'rtl',
  en: 'ltr',
  hy: 'ltr',
};

export const LOCALE_LABELS: Record<AppLocale, string> = {
  fa: 'فارسی',
  en: 'English',
  hy: 'Հայերեն',
};