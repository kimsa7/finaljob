import { getLocale, getTranslations } from 'next-intl/server';
import { z } from 'zod';
import { job } from '@job1838/contracts';
import { Link } from '@/i18n/navigation';
import { JobCard } from '@/components/job-card';
import { apiFetch } from '@/lib/api';
import type { AppLocale } from '@/i18n/routing';

const jobsPage = z.object({
  items: z.array(job),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

/** Live smart job preview — Jobvision/Estekhdam-style speed and clarity. */
export async function JobsPreview() {
  const t = await getTranslations('jobsPreview');
  const locale = (await getLocale()) as AppLocale;

  let items: z.infer<typeof job>[] = [];
  let failed = false;
  try {
    const res = await apiFetch('/jobs?pageSize=4', { schema: jobsPage, cache: 'no-store' });
    items = res.items;
  } catch {
    failed = true;
  }

  return (
    <section className="bg-white" aria-labelledby="jobs-preview-title">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="jobs-preview-title" className="text-2xl font-extrabold sm:text-3xl">
            {t('title')}
          </h2>
          <Link
            href="/jobs"
            className="text-sm font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline"
          >
            {t('viewAll')}
          </Link>
        </div>

        {failed ? (
          <p className="mt-8 rounded-[var(--radius-card)] border border-black/10 bg-[var(--cream-50)] p-6 text-sm text-black/60">
            {t('loadError')}
          </p>
        ) : items.length === 0 ? (
          <p className="mt-8 rounded-[var(--radius-card)] border border-black/10 bg-[var(--cream-50)] p-6 text-sm text-black/60">
            {t('empty')}
          </p>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {items.map((j) => (
              <li key={j.id}>
                <JobCard job={j} locale={locale} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}