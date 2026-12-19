'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { application, job } from '@job1838/contracts';
import { Card } from '@job1838/ui';
import { Link } from '@/i18n/navigation';
import { getSessionUser } from '@/lib/api';
import { authedFetch } from '@/lib/session';

export default function DashboardPage() {
  const t = useTranslations('portal');
  const jt = useTranslations('jobs');
  const user = getSessionUser();
  const isEmployer = user?.roles.includes('EMPLOYER') ?? false;
  const isFinance = user?.roles.includes('FINANCE_MANAGER') ?? false;

  const applications = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => authedFetch('/applications', { schema: z.array(application) }),
    enabled: !isEmployer && !isFinance,
  });

  const myJobs = useQuery({
    queryKey: ['my-jobs'],
    queryFn: () => authedFetch('/jobs/mine', { schema: z.array(job) }),
    enabled: isEmployer,
  });

  return (
    <div className="grid gap-6">
      <h2 className="text-lg font-bold">{isEmployer ? t('employerHome') : t('candidateHome')}</h2>

      {isFinance ? (
        <Card>
          <h3 className="font-bold">{t('financeTitle')}</h3>
          <Link
            href="/finance/split-rules"
            className="mt-4 inline-block text-sm font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline"
          >
            {t('financeTitle')}
          </Link>
        </Card>
      ) : isEmployer ? (
        <Card>
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-bold">{t('recentJobs')}</h3>
            <Link href="/employer/jobs" className="text-sm font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline">
              {t('employerJobs')}
            </Link>
          </div>
          {myJobs.data && myJobs.data.length > 0 ? (
            <ul className="mt-4 divide-y divide-black/5">
              {myJobs.data.slice(0, 5).map((j) => (
                <li key={j.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="font-semibold">{j.title}</span>
                  <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs">{t(`jobStatus.${j.status}`)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-black/50">{t('noApplicants')}</p>
          )}
          <p className="mt-4 text-xs text-black/50">{t('psychNote')}</p>
        </Card>
      ) : (
        <Card>
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-bold">{t('recentApplications')}</h3>
            <Link href="/jobs" className="text-sm font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline">
              {t('browseJobs')}
            </Link>
          </div>
          {applications.data && applications.data.length > 0 ? (
            <ul className="mt-4 divide-y divide-black/5">
              {applications.data.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="tnum text-black/60" dir="ltr">
                    #{a.id.slice(0, 8)}
                  </span>
                  <span className="rounded-full bg-[var(--brand-green-a11y)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-green-a11y)]">
                    {t(`status.${a.status}`)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-black/50">{t('noApplications')}</p>
          )}
          <p className="mt-4 text-xs text-black/50">{jt('title')}</p>
        </Card>
      )}
    </div>
  );
}