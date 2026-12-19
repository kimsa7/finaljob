'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { application, applyInput, job, resume } from '@job1838/contracts';
import { Button, Card, Input } from '@job1838/ui';
import { Link } from '@/i18n/navigation';
import { ApiClientError, apiFetch } from '@/lib/api';
import { authedFetch } from '@/lib/session';
import { playChime } from '@/lib/sound';

export function ApplyForm({ jobId }: { jobId: string }) {
  const t = useTranslations('portal');
  const at = useTranslations('auth');
  const [resumeId, setResumeId] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [done, setDone] = useState(false);

  const jobQuery = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => apiFetch(`/jobs/${jobId}`, { schema: job }),
  });

  const resumes = useQuery({
    queryKey: ['my-resumes'],
    queryFn: () => authedFetch('/resumes', { schema: z.array(resume) }),
  });

  const apply = useMutation({
    mutationFn: () => {
      const parsed = applyInput.parse({
        jobId,
        resumeId: resumeId || resumes.data?.find((r) => r.isDefault)?.id || resumes.data?.[0]?.id,
        coverNote: coverNote || null,
      });
      return authedFetch('/applications', { method: 'POST', body: parsed, schema: application });
    },
    onSuccess: () => {
      setDone(true);
      playChime();
    },
  });

  if (done) {
    return (
      <Card className="max-w-xl">
        <p role="status" className="font-semibold text-[var(--success)]">
          {t('applyDone')}
        </p>
        <Link href="/applications" className="mt-4 inline-block text-sm font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline">
          {t('applications')}
        </Link>
      </Card>
    );
  }

  const noResumes = resumes.data !== undefined && resumes.data.length === 0;

  return (
    <Card className="max-w-xl">
      <h2 className="text-lg font-bold">{t('applyTitle')}</h2>
      {jobQuery.data ? <p className="mt-1 text-sm text-black/60">{jobQuery.data.title}</p> : null}

      {noResumes ? (
        <div className="mt-6">
          <p className="text-sm text-black/60">{t('resumeEmpty')}</p>
          <Link href="/resumes" className="mt-3 inline-block text-sm font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline">
            {t('resumeNew')}
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          <div>
            <label htmlFor="apply-resume" className="mb-1 block text-sm font-semibold">
              {t('applyResume')}
            </label>
            <select
              id="apply-resume"
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value)}
              className="w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3.5 py-2.5 text-sm"
            >
              {resumes.data?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.isDefault ? ' ★' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="apply-cover" className="mb-1 block text-sm font-semibold">
              {t('applyCover')}
            </label>
            <Input id="apply-cover" value={coverNote} onChange={(e) => setCoverNote(e.target.value)} maxLength={2000} />
          </div>

          {apply.error ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {apply.error instanceof ApiClientError ? at(`errors.${apply.error.code}`) : at('errors.INTERNAL')}
            </p>
          ) : null}

          <Button onClick={() => apply.mutate()} disabled={apply.isPending || !resumes.data?.length} className="w-fit">
            {t('applySubmit')}
          </Button>
        </div>
      )}
    </Card>
  );
}