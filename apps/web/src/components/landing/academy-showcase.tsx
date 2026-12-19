import { useLocale, useTranslations } from 'next-intl';
import { SkillBadge } from '@job1838/ui';
import type { AppLocale } from '@/i18n/routing';
import { CertificateCard } from '@/components/landing/certificate-card';

const SCHOOLS = [
  'management',
  'technical',
  'sales',
  'tech',
  'personal',
  'entrepreneurship',
  'international',
] as const;

/** 7-school showcase + holographic certificate + the 3-state skill rule. */
export function AcademyShowcase() {
  const t = useTranslations('academy');
  const locale = useLocale() as AppLocale;

  return (
    <section id="academy" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="academy-title">
      <h2 id="academy-title" className="text-2xl font-extrabold sm:text-3xl">
        {t('title')}
      </h2>
      <p className="mt-2 text-black/60">{t('subtitle')}</p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SCHOOLS.map((school) => (
          <li
            key={school}
            className="rounded-[var(--radius-card)] border border-[var(--dept-academy-glow)]/30 bg-[var(--dept-academy)] p-4 text-sm font-semibold text-[var(--ink-on-dark)]"
          >
            {t(`schools.${school}`)}
          </li>
        ))}
      </ul>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-2">
        <CertificateCard />
        <div>
          <h3 className="text-lg font-bold">{t('certTitle')}</h3>
          <p className="mt-2 text-sm leading-relaxed text-black/60">{t('certDesc')}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <SkillBadge state="WATCHED" locale={locale} />
            <SkillBadge state="COMPLETED" locale={locale} />
            <SkillBadge state="VERIFIED" locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}