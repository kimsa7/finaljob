'use client';

import { useEffect, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@job1838/ui';
import { Link, useRouter } from '@/i18n/navigation';
import { getSessionUser } from '@/lib/api';
import { useLogout, useSession } from '@/lib/session';

/** Authenticated workspace shell — guards unauthenticated access client-side. */
export default function PortalLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('portal');
  const session = useSession();
  const router = useRouter();
  const logout = useLogout();
  const user = getSessionUser();
  const isEmployer = user?.roles.includes('EMPLOYER') ?? false;
  const isFinance = user?.roles.includes('FINANCE_MANAGER') ?? false;

  useEffect(() => {
    if (!session.isLoading && !session.data) router.replace('/login');
  }, [session.isLoading, session.data, router]);

  if (session.isLoading || !session.data) {
    return <p className="px-4 py-20 text-center text-sm text-black/50">…</p>;
  }

  const links = isFinance
    ? [
        { href: '/dashboard', label: t('dashboard') },
        { href: '/finance/split-rules', label: t('financeTitle') },
      ]
    : isEmployer
      ? [
          { href: '/dashboard', label: t('dashboard') },
          { href: '/employer/jobs', label: t('employerJobs') },
        ]
      : [
          { href: '/dashboard', label: t('dashboard') },
          { href: '/profile', label: t('profile') },
          { href: '/resumes', label: t('resumes') },
          { href: '/applications', label: t('applications') },
        ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-extrabold sm:text-2xl">
          {t('welcome', { name: session.data.fullName })}
        </h1>
        <Button
          variant="ghost"
          ripple={false}
          onClick={() => {
            logout();
            router.push('/');
            router.refresh();
          }}
        >
          {t('logout')}
        </Button>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2 border-b border-black/10 pb-4" aria-label={t('dashboard')}>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="rounded-full border border-black/15 px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-green-a11y)]"
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="mt-8">{children}</div>
    </div>
  );
}