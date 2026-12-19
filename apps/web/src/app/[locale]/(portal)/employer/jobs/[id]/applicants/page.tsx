import { setRequestLocale } from 'next-intl/server';
import { ApplicantsBoard } from '@/components/portal/applicants-board';

export default async function ApplicantsPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <ApplicantsBoard jobId={id} />;
}