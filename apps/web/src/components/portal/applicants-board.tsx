'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import {
  APPLICATION_TRANSITIONS,
  application,
  resume,
  type Application,
  type ApplicationStatus,
} from '@job1838/contracts';
import { Button, Card } from '@job1838/ui';
import { authedFetch } from '@/lib/session';
import { playTap, playWhoosh } from '@/lib/sound';

const COLUMNS: ApplicationStatus[] = ['SUBMITTED', 'SCREENING', 'REFERRED', 'INTERVIEW', 'OFFER', 'HIRED'];
const CLOSED: ApplicationStatus[] = ['REJECTED', 'WITHDRAWN'];

/** Kanban ATS pipeline — transitions enforced by the shared contract + API. */
export function ApplicantsBoard({ jobId }: { jobId: string }) {
  const t = useTranslations('portal');
  const queryClient = useQueryClient();
  const [viewing, setViewing] = useState<string | null>(null);

  const applicants = useQuery({
    queryKey: ['applicants', jobId],
    queryFn: () => authedFetch(`/applications/job/${jobId}`, { schema: z.array(application) }),
  });

  const resumeQuery = useQuery({
    queryKey: ['application-resume', viewing],
    queryFn: () => authedFetch(`/applications/${viewing}/resume`, { schema: resume }),
    enabled: viewing !== null,
  });

  const transition = useMutation({
    mutationFn: ({ id, to }: { id: string; to: ApplicationStatus }) =>
      authedFetch(`/applications/${id}/transition`, { method: 'POST', body: { to }, schema: application }),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['applicants', jobId] });
      if (vars.to === 'HIRED') playWhoosh();
      else playTap();
    },
  });

  const byStatus = (s: ApplicationStatus): Application[] =>
    applicants.data?.filter((a) => a.status === s) ?? [];

  return (
    <div className="grid gap-6">
      <h2 className="text-lg font-bold">{t('applicants')}</h2>
      <p className="text-xs text-black/50">{t('psychNote')}</p>

      {applicants.data && applicants.data.length === 0 ? (
        <p className="text-sm text-black/50">{t('noApplicants')}</p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        {COLUMNS.map((status) => (
          <section key={status} aria-label={t(`status.${status}`)} className="rounded-[var(--radius-card)] bg-black/[0.03] p-3">
            <h3 className="flex items-center justify-between text-sm font-bold">
              {t(`status.${status}`)}
              <span className="tnum rounded-full bg-white px-2 py-0.5 text-xs text-black/60">
                {byStatus(status).length}
              </span>
            </h3>
            <ul className="mt-3 grid gap-2">
              {byStatus(status).map((a) => (
                <li key={a.id}>
                  <Card className="p-3">
                    <p className="tnum text-xs font-semibold" dir="ltr">
                      #{a.id.slice(0, 8)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Button variant="secondary" ripple={false} className="px-2 py-1 text-xs" onClick={() => setViewing(a.id)}>
                        {t('viewResume')}
                      </Button>
                      {APPLICATION_TRANSITIONS[a.status]
                        .filter((to) => to !== 'WITHDRAWN')
                        .map((to) => (
                          <Button
                            key={to}
                            variant="ghost"
                            ripple={false}
                            className="px-2 py-1 text-xs"
                            disabled={transition.isPending}
                            onClick={() => transition.mutate({ id: a.id, to })}
                          >
                            {t(`status.${to}`)}
                          </Button>
                        ))}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {CLOSED.some((s) => byStatus(s).length > 0) ? (
        <div className="flex flex-wrap gap-2">
          {CLOSED.flatMap((s) =>
            byStatus(s).map((a) => (
              <span key={a.id} className="tnum rounded-full bg-black/5 px-3 py-1 text-xs text-black/60" dir="ltr">
                #{a.id.slice(0, 8)} · {t(`status.${s}`)}
              </span>
            )),
          )}
        </div>
      ) : null}

      {viewing !== null ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={t('viewResume')}>
          <Card className="max-h-[80vh] w-full max-w-2xl overflow-y-auto">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-bold">{resumeQuery.data?.name ?? '…'}</h3>
              <Button variant="ghost" ripple={false} onClick={() => setViewing(null)}>
                {t('close')}
              </Button>
            </div>
            {resumeQuery.data ? (
              <div className="mt-4">
                <p className="text-sm text-black/60">{resumeQuery.data.headline ?? ''}</p>
                <ul className="mt-4 grid gap-3">
                  {resumeQuery.data.sections.map((s, i) => (
                    <li key={i} className="rounded-[var(--radius-input)] border border-black/10 p-3">
                      <p className="text-xs font-semibold text-[var(--brand-green-a11y)]">{t(`sectionKinds.${s.kind}`)}</p>
                      <p className="mt-1 font-semibold">{s.title}</p>
                      {s.organization ? <p className="text-sm text-black/60">{s.organization}</p> : null}
                      {s.description ? <p className="mt-1 text-sm text-black/70">{s.description}</p> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 text-sm text-black/50">…</p>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}