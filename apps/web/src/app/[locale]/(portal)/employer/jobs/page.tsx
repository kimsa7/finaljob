'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { EMPLOYMENT_TYPES, job, jobCreateInput } from '@job1838/contracts';
import { Button, Card, Input } from '@job1838/ui';
import { Link } from '@/i18n/navigation';
import { authedFetch } from '@/lib/session';
import { playChime, playTap } from '@/lib/sound';

export default function EmployerJobsPage() {
  const t = useTranslations('portal');
  const jt = useTranslations('jobs');
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const myJobs = useQuery({
    queryKey: ['my-jobs'],
    queryFn: () => authedFetch('/jobs/mine', { schema: z.array(job) }),
  });

  const create = useMutation({
    mutationFn: (body: unknown) => authedFetch('/jobs', { method: 'POST', body, schema: job }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-jobs'] });
      setCreating(false);
      playChime();
    },
  });

  const publish = useMutation({
    mutationFn: (id: string) => authedFetch(`/jobs/${id}/publish`, { method: 'POST', schema: job }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-jobs'] });
      playTap();
    },
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const salaryMin = String(fd.get('salaryMin') ?? '');
    const salaryMax = String(fd.get('salaryMax') ?? '');
    const parsed = jobCreateInput.safeParse({
      title: String(fd.get('title') ?? ''),
      description: String(fd.get('description') ?? ''),
      city: String(fd.get('city') ?? ''),
      employmentType: String(fd.get('employmentType') ?? 'FULL_TIME'),
      salaryMin: salaryMin ? Number(salaryMin) : null,
      salaryMax: salaryMax ? Number(salaryMax) : null,
    });
    if (!parsed.success) return;
    create.mutate(parsed.data);
  }

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">{t('employerJobs')}</h2>
        <Button onClick={() => setCreating((v) => !v)} className="w-fit">
          {t('jobNew')}
        </Button>
      </div>

      {creating ? (
        <Card className="border-[var(--brand-green-a11y)]/30">
          <form onSubmit={onSubmit} className="grid gap-4">
            <div>
              <label htmlFor="job-title" className="mb-1 block text-sm font-semibold">{t('jobTitle')}</label>
              <Input id="job-title" name="title" required minLength={3} maxLength={160} />
            </div>
            <div>
              <label htmlFor="job-desc" className="mb-1 block text-sm font-semibold">{t('jobDesc')}</label>
              <textarea
                id="job-desc"
                name="description"
                required
                minLength={20}
                maxLength={20000}
                rows={5}
                className="w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="job-city" className="mb-1 block text-sm font-semibold">{t('jobCity')}</label>
                <Input id="job-city" name="city" required minLength={2} maxLength={80} />
              </div>
              <div>
                <label htmlFor="job-type" className="mb-1 block text-sm font-semibold">{t('jobType')}</label>
                <select
                  id="job-type"
                  name="employmentType"
                  className="w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3.5 py-2.5 text-sm"
                >
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>{jt(`types.${type}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="job-salary-min" className="mb-1 block text-sm font-semibold">{t('jobSalaryMin')}</label>
                <Input id="job-salary-min" name="salaryMin" type="number" min={0} dir="ltr" />
              </div>
              <div>
                <label htmlFor="job-salary-max" className="mb-1 block text-sm font-semibold">{t('jobSalaryMax')}</label>
                <Input id="job-salary-max" name="salaryMax" type="number" min={0} dir="ltr" />
              </div>
            </div>
            <Button type="submit" disabled={create.isPending} className="w-fit">
              {t('jobCreate')}
            </Button>
          </form>
        </Card>
      ) : null}

      <ul className="grid gap-3">
        {myJobs.data?.map((j) => (
          <li key={j.id}>
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">{j.title}</p>
                <p className="mt-0.5 text-sm text-black/60">
                  {j.city} · {jt(`types.${j.employmentType}`)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-black/5 px-3 py-1 text-xs font-semibold">
                  {t(`jobStatus.${j.status}`)}
                </span>
                {j.status === 'DRAFT' ? (
                  <Button variant="secondary" ripple={false} onClick={() => publish.mutate(j.id)} disabled={publish.isPending}>
                    {t('jobPublish')}
                  </Button>
                ) : null}
                <Link
                  href={`/employer/jobs/${j.id}/applicants`}
                  className="rounded-[var(--radius-input)] border border-[var(--brand-green-a11y)] px-4 py-1.5 text-sm font-semibold text-[var(--brand-green-a11y)] transition-colors hover:bg-[var(--brand-green-a11y)]/10"
                >
                  {t('applicants')}
                </Link>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <p className="text-xs text-black/50">{t('psychNote')}</p>
    </div>
  );
}