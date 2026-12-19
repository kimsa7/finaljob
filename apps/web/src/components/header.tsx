'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { BrandMark } from '@/components/brand-mark';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { SoundToggle } from '@/components/sound-toggle';

/** Glassmorphic sticky header on the dark executive surface. */
export function Header() {
  const t = useTranslations('nav');

  const links = [
    { href: '/jobs', label: t('jobs') },
    { href: '/#academy', label: t('academy') },
    { href: '/#departments', label: t('assessment') },
    { href: '/#b2b', label: t('organizations') },
  ] as const;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--navy-teal-950)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" aria-label={t('home')} className="shrink-0 text-xl">
          <BrandMark />
        </Link>

        <nav aria-label={t('home')} className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-1.5 text-sm text-[var(--ink-on-dark)] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)]"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <SoundToggle />
          <LocaleSwitcher className="hidden sm:inline-flex" />
          <Link
            href="/login"
            className="rounded-[var(--radius-input)] px-3 py-1.5 text-sm font-semibold text-[var(--ink-on-dark)] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)]"
          >
            {t('login')}
          </Link>
          <Link
            href="/register"
            className="rounded-[var(--radius-input)] bg-[var(--brand-lime)] px-4 py-1.5 text-sm font-bold text-[var(--navy-teal-950)] transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)]"
          >
            {t('register')}
          </Link>
        </div>
      </div>
    </header>
  );
}