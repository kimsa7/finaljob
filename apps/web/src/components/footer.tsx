import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { BrandMark } from '@/components/brand-mark';
import { LocaleSwitcher } from '@/components/locale-switcher';

export function Footer() {
  const t = useTranslations('footer');
  const nav = useTranslations('nav');
  const verify = useTranslations('verify');

  return (
    <footer className="surface-dark bg-[var(--navy-teal-950)] text-[var(--ink-on-dark)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md">
            <BrandMark className="text-2xl" />
            <p className="mt-3 text-xs font-semibold tracking-wide text-[var(--brand-lime)]" dir="ltr">
              {t('tagline')}
            </p>
            <p className="mt-1 text-xs text-white/60" dir="ltr">
              {t('motto')}
            </p>
          </div>

          <nav aria-label={nav('home')} className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/jobs" className="hover:text-[var(--brand-lime)]">
              {nav('jobs')}
            </Link>
            <Link href="/#academy" className="hover:text-[var(--brand-lime)]">
              {nav('academy')}
            </Link>
            <Link href="/#b2b" className="hover:text-[var(--brand-lime)]">
              {nav('organizations')}
            </Link>
            <Link href="/#verify" className="hover:text-[var(--brand-lime)]">
              {verify('title')}
            </Link>
          </nav>

          <LocaleSwitcher />
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('rights')}</p>
          <div className="flex gap-5">
            <span>{t('privacy')}</span>
            <span>{t('terms')}</span>
            <span>{t('contact')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}