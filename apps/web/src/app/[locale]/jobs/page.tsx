import { getTranslations, setRequestLocale } from 'next-intl/server';
import { z } from 'zod';
import { EMPLOYMENT_TYPES, job, jobFilterQuery } from '@job1838/contracts';
import { Button, Input } from '@job1838/ui';
import { Link } from '@/i18n/navigation';
import { JobCard } from '@/components/job-card';
import { apiFetch } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import type { AppLocale } from '@/i18n/routing';

const jobsPage = z.object({
  items: z.array(job),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

function buildQuery(filters: z.infer<typeof jobFilterQuery>, page: number, locale: string): string {
  const qs = new URLSearchParams();
  if (filters.q) qs.set('q', filters.q);
  if (filters.q) qs.set('locale', locale);
  if (filters.city) qs.set('city', filters.city);
  if (filters.employmentType) qs.set('employmentType', filters.employmentType);
  if (page > 1) qs.set('page', String(page));
  return qs.toString();
}

export default async function JobsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('jobs');
  const pt = await getTranslations('jobsPreview');
  const appLocale = locale as AppLocale;

  const sp = await searchParams;
  const parsed = jobFilterQuery.safeParse(sp);
  const filters = parsed.success ? parsed.data : jobFilterQuery.parse({});

  let result: z.infer<typeof jobsPage> | null = null;
  let failed = false;
  try {
    result = await apiFetch(`/jobs?${buildQuery(filters, filters.page, locale)}`, {
      schema: jobsPage,
      cache: 'no-store',
    });
  } catch {
    failed = true;
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">{t('title')}</h1>

      {/* Server-side GET filters — works without JS. */}
      <form method="get" action={`/${locale}/jobs`} className="mt-6 grid gap-3 sm:grid-cols-[1fr_180px_180px_auto]">
        <Input name="q" defaultValue={filters.q ?? ''} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} />
        <Input name="city" defaultValue={filters.city ?? ''} placeholder={t('city')} aria-label={t('city')} />
        <select
          name="employmentType"
          defaultValue={filters.employmentType ?? ''}
          aria-label={t('employmentType')}
          className="w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--brand-green-a11y)]"
        >
          <option value="">{t('employmentType')}</option>
          {EMPLOYMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`types.${type}`)}
            </option>
          ))}
        </select>
        <Button type="submit" ripple={false}>
          {t('filter')}
        </Button>
      </form>

      {failed ? (
        <p className="mt-8 rounded-[var(--radius-card)] border border-black/10 bg-white p-6 text-sm text-black/60">
          {pt('loadError')}
        </p>
      ) : result && result.items.length > 0 ? (
        <>
          <p className="tnum mt-6 text-sm text-black/60">
            {t('resultsCount', { count: result.total })}
          </p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((j) => (
              <li key={j.id}>
                <JobCard job={j} locale={appLocale} />
              </li>
            ))}
          </ul>

          {totalPages > 1 ? (
            <nav className="mt-8 flex items-center justify-center gap-4 text-sm" aria-label={t('page', { page: filters.page })}>
              {filters.page > 1 ? (
                <Link
                  href={`/jobs?${buildQuery(filters, filters.page - 1, locale)}`}
                  className="rounded-[var(--radius-input)] border border-black/15 px-4 py-2 font-semibold hover:bg-black/5"
                >
                  ←
                </Link>
              ) : null}
              <span className="tnum text-black/60">{t('page', { page: formatNumber(filters.page, appLocale) })}</span>
              {filters.page < totalPages ? (
                <Link
                  href={`/jobs?${buildQuery(filters, filters.page + 1, locale)}`}
                  className="rounded-[var(--radius-input)] border border-black/15 px-4 py-2 font-semibold hover:bg-black/5"
                >
                  →
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      ) : (
        <p className="mt-8 rounded-[var(--radius-card)] border border-black/10 bg-white p-6 text-sm text-black/60">
          {t('empty')}
        </p>
      )}
    </section>
  );
}