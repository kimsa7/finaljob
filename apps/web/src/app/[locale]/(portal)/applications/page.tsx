'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { z } from 'zod';
import { application, canTransition } from '@job1838/contracts';
import { Button, Card } from '@job1838/ui';
import { Link } from '@/i18n/navigation';
import { formatDate } from '@/lib/format';
import type { AppLocale } from '@/i18n/routing';
import { authedFetch } from '@/lib/session';
import { playTap } from '@/lib/sound';

export default function ApplicationsPage() {
  const t = useTranslations('portal');
  const locale = useLocale() as AppLocale;
  const queryClient = useQueryClient();

  const applications = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => authedFetch('/applications', { schema: z.array(application) }),
  });

  const withdraw = useMutation({
    mutationFn: (id: string) =>
      authedFetch(`/applications/${id}/transition`, {
        method: 'POST',
        body: { to: 'WITHDRAWN' },
        schema: application,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-applications'] });
      playTap();
    },
  });

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">{t('applications')}</h2>
        <Link href="/jobs" className="text-sm font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline">
          {t('browseJobs')}
        </Link>
      </div>

      {applications.data && applications.data.length === 0 ? (
        <p className="text-sm text-black/50">{t('noApplications')}</p>
      ) : null}

      <ul className="grid gap-3">
        {applications.data?.map((a) => (
          <li key={a.id}>
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="tnum text-sm font-semibold" dir="ltr">
                  #{a.id.slice(0, 8)}
                </p>
                <p className="mt-0.5 text-xs text-black/50">{formatDate(a.createdAt, locale)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[var(--brand-green-a11y)]/10 px-3 py-1 text-xs font-semibold text-[var(--brand-green-a11y)]">
                  {t(`status.${a.status}`)}
                </span>
                {canTransition(a.status, 'WITHDRAWN') ? (
                  <Button variant="ghost" ripple={false} onClick={() => withdraw.mutate(a.id)} disabled={withdraw.isPending}>
                    {t('withdraw')}
                  </Button>
                ) : null}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}