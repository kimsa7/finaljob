import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card } from '@job1838/ui';
import { LoginForm } from '@/components/auth/login-form';

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('auth');

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-extrabold">{t('loginTitle')}</h1>
      <Card className="mt-6">
        <LoginForm />
      </Card>
    </section>
  );
}