'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { LOCALE_LABELS, routing, type AppLocale } from '@/i18n/routing';
import { cn } from '@job1838/ui';

/** Zero-CLS locale switch: same path, new locale; fonts are preloaded for all scripts. */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div
      role="group"
      aria-label={t('language')}
      className={cn('inline-flex items-center gap-1 text-xs font-medium', className)}
    >
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-current={l === locale ? 'true' : undefined}
          onClick={() => router.replace(pathname, { locale: l as AppLocale })}
          className={cn(
            'rounded-full px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)]',
            l === locale
              ? 'bg-[var(--brand-lime)] text-[var(--navy-teal-950)]'
              : 'text-[var(--ink-on-dark)] hover:bg-white/10',
          )}
        >
          {LOCALE_LABELS[l as AppLocale]}
        </button>
      ))}
    </div>
  );
}