import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Card } from '@job1838/ui';
import { Hero } from '@/components/landing/hero';
import { StatsBand } from '@/components/landing/stats-band';
import { Lifecycle } from '@/components/landing/lifecycle';
import { DepartmentCard } from '@/components/landing/department-card';
import { JobsPreview } from '@/components/landing/jobs-preview';
import { AcademyShowcase } from '@/components/landing/academy-showcase';
import { VerifyForm } from '@/components/landing/verify-form';

const DEPARTMENTS = [
  { key: 'industry', fill: 'var(--dept-industry)', glow: '#14b8a6' },
  { key: 'assessment', fill: 'var(--dept-assessment)', glow: '#89e14d' },
  { key: 'consulting', fill: 'var(--dept-consulting)', glow: '#f59e0b' },
  { key: 'legal', fill: 'var(--dept-legal)', glow: '#06b6d4' },
  { key: 'academy', fill: 'var(--dept-academy)', glow: '#8b5cf6' },
] as const;

const PROFILE_STEPS = ['gap', 'plan', 'eval', 'referral', 'retention'] as const;

export default function HomePage() {
  const t = useTranslations();

  return (
    <>
      <Hero />

      {/* Trust strip — honest social proof only (ethical red lines). */}
      <section className="border-b border-black/10 bg-white" aria-label={t('trust.title')}>
        <ul className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {(['licensed', 'experts', 'privacy', 'honest'] as const).map((k) => (
            <li key={k} className="flex items-start gap-2">
              <span aria-hidden className="mt-0.5 font-bold text-[var(--brand-green-a11y)]">
                ✓
              </span>
              <span>{t(`trust.${k}`)}</span>
            </li>
          ))}
        </ul>
      </section>

      <StatsBand />

      <Lifecycle />

      {/* Department explorer — poster-measured jewel tones with glow borders. */}
      <section
        id="departments"
        className="surface-dark bg-[var(--navy-teal-950)] text-[var(--ink-on-dark)]"
        aria-labelledby="departments-title"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="departments-title" className="text-2xl font-extrabold sm:text-3xl">
            {t('departments.title')}
          </h2>
          <p className="mt-2 text-white/60">{t('departments.subtitle')}</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map((d) => (
              <DepartmentCard
                key={d.key}
                name={t(`departments.items.${d.key}.name`)}
                desc={t(`departments.items.${d.key}.desc`)}
                fill={d.fill}
                glow={d.glow}
              />
            ))}
          </div>
        </div>
      </section>

      <JobsPreview />
      <AcademyShowcase />

      {/* Smart Professional Profile — the mandatory sales-manager scenario. */}
      <section className="bg-white" aria-labelledby="profile-title">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="profile-title" className="text-2xl font-extrabold sm:text-3xl">
            {t('profile.title')}
          </h2>
          <p className="mt-2 text-black/60">{t('profile.subtitle')}</p>
          <Card className="mt-8 border-[var(--brand-green-a11y)]/25">
            <h3 className="font-bold">{t('profile.scenarioTitle')}</h3>
            <p className="mt-2 text-sm leading-relaxed text-black/70">{t('profile.scenario')}</p>
            <ol className="mt-5 flex flex-wrap gap-2">
              {PROFILE_STEPS.map((step, i) => (
                <li
                  key={step}
                  className="rounded-full border border-[var(--brand-green-a11y)]/30 bg-[var(--brand-green-a11y)]/5 px-3 py-1 text-xs font-semibold text-[var(--brand-green-a11y)]"
                >
                  {i + 1}. {t(`profile.steps.${step}`)}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </section>

      {/* B2B */}
      <section id="b2b" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="b2b-title">
        <div className="rounded-[var(--radius-hero)] bg-[var(--navy-teal-900)] p-8 text-[var(--ink-on-dark)] sm:p-12">
          <h2 id="b2b-title" className="text-2xl font-extrabold sm:text-3xl">
            {t('b2b.title')}
          </h2>
          <p className="mt-3 max-w-2xl text-white/70">{t('b2b.desc')}</p>
          <Link
            href="/register"
            className="mt-7 inline-flex rounded-[var(--radius-input)] bg-[var(--brand-lime)] px-6 py-2.5 text-sm font-bold text-[var(--navy-teal-950)] transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)]"
          >
            {t('b2b.cta')}
          </Link>
        </div>
      </section>

      {/* Certificate verification */}
      <section id="verify" className="border-t border-black/10 bg-white" aria-labelledby="verify-title">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6">
          <div>
            <h2 id="verify-title" className="text-2xl font-extrabold sm:text-3xl">
              {t('verify.title')}
            </h2>
            <p className="mt-2 text-black/60">{t('verify.desc')}</p>
          </div>
          <VerifyForm />
          <p className="text-xs text-black/50">{t('verify.disclaimer')}</p>
        </div>
      </section>
    </>
  );
}