import { useTranslations } from 'next-intl';
import type { Job } from '@job1838/contracts';
import { Card } from '@job1838/ui';
import { Link } from '@/i18n/navigation';
import { formatSalaryRange, type Currency } from '@/lib/format';
import type { AppLocale } from '@/i18n/routing';

export function JobCard({ job, locale }: { job: Job; locale: AppLocale }) {
  const t = useTranslations('jobsPreview');
  const jt = useTranslations('jobs');
  const salary = formatSalaryRange(job.salaryMin, job.salaryMax, job.currency as Currency, locale);

  return (
    <Card className="flex h-full flex-col gap-3">
      <div>
        <h3 className="font-bold">{job.title}</h3>
        <p className="mt-0.5 text-sm text-black/60">{job.organizationName}</p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-black/5 px-2.5 py-1">{job.city}</span>
        <span className="rounded-full bg-black/5 px-2.5 py-1">
          {jt(`types.${job.employmentType}`)}
        </span>
      </div>
      <p className="tnum mt-auto text-sm font-semibold text-[var(--brand-green-a11y)]">
        {salary ?? t('negotiable')}
      </p>
      <Link
        href={`/apply/${job.id}`}
        className="inline-flex w-fit rounded-[var(--radius-input)] border border-[var(--brand-green-a11y)] px-4 py-1.5 text-sm font-semibold text-[var(--brand-green-a11y)] transition-colors hover:bg-[var(--brand-green-a11y)]/10"
      >
        {t('apply')}
      </Link>
    </Card>
  );
}