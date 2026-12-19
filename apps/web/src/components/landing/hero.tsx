import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { HeroVisual } from '@/components/landing/hero-visual';

/** Dark executive hero. The headline is the LCP element — never the visual. */
export function Hero() {
  const t = useTranslations('hero');

  return (
    <section className="surface-dark bg-[var(--navy-teal-950)] text-[var(--ink-on-dark)]">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <p className="inline-flex rounded-full border border-[var(--brand-lime)]/40 px-4 py-1 text-xs font-semibold text-[var(--brand-lime)]">
            {t('tagline')}
          </p>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
            {t('headline')}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-white/75">{t('subheadline')}</p>
          <div className="mt-8">
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-[var(--radius-input)] bg-[var(--brand-lime)] px-7 py-3 text-base font-bold text-[var(--navy-teal-950)] transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)]"
            >
              {t('cta')}
            </Link>
          </div>
          <p className="mt-5 text-sm text-white/55">{t('motto')}</p>
        </div>

        <div className="flex justify-center lg:justify-end">
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}