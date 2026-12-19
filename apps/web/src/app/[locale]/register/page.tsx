import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card } from '@job1838/ui';
import { RegisterForm } from '@/components/auth/register-form';

export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('auth');

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-extrabold">{t('registerTitle')}</h1>
      <Card className="mt-6">
        <RegisterForm />
      </Card>
    </section>
  );
}