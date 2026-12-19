import { setRequestLocale } from 'next-intl/server';
import { ApplyForm } from '@/components/portal/apply-form';

export default async function ApplyPage({
  params,
}: {
  params: Promise<{ locale: string; jobId: string }>;
}) {
  const { locale, jobId } = await params;
  setRequestLocale(locale);
  return <ApplyForm jobId={jobId} />;
}