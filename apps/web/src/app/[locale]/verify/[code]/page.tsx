import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card } from '@job1838/ui';

/**
 * Public certificate verification URL target.
 * The verification service ships with the Academy (Phase 3); until then this
 * page states that honestly instead of faking a result.
 */
export default async function VerifyPage({
  params,
}: {
  params: Promise<{ locale: string; code: string }>;
}) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('verify');

  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <h1 className="text-2xl font-extrabold">{t('title')}</h1>
      <Card className="mt-8">
        <p className="text-sm text-black/60">{t('desc')}</p>
        <p className="tnum mt-4 rounded-[var(--radius-input)] bg-black/5 px-4 py-3 text-center font-bold" dir="ltr">
          {decodeURIComponent(code)}
        </p>
        <p className="mt-4 text-sm text-black/60">
          {locale === 'fa'
            ? 'سرویس راستی‌آزمایی عمومی همراه با آکادمی JOB1838 (فاز ۳) راه‌اندازی می‌شود. کد شما ثبت شد؛ پس از راه‌اندازی، نتیجه اصالت گواهی در همین نشانی نمایش داده می‌شود.'
            : locale === 'hy'
              ? 'Հանրային ստուգման ծառայությունը կգործարկվի JOB1838 Ակադեմիայի հետ (Փուլ 3)։ Ձեր կոդը գրանցվել է. գործարկումից հետո արդյունքը կցուցադրվի այս հասցեում։'
              : 'The public verification service launches with JOB1838 Academy (Phase 3). Your code has been noted; once live, the authenticity result will appear at this URL.'}
        </p>
      </Card>
      <p className="mt-6 text-xs text-black/50">{t('disclaimer')}</p>
    </section>
  );
}