'use client';

import { useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { authResponse, registerInput } from '@job1838/contracts';
import { Button, Input } from '@job1838/ui';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiClientError, apiFetch, storeSessionUser, storeTokens } from '@/lib/api';
import { playChime } from '@/lib/sound';
import type { AppLocale } from '@/i18n/routing';

const INTENTS = ['CANDIDATE', 'EMPLOYER', 'STUDENT', 'INSTRUCTOR'] as const;

export function RegisterForm() {
  const t = useTranslations('auth');
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [intent, setIntent] = useState<(typeof INTENTS)[number]>('CANDIDATE');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = registerInput.safeParse({
      fullName,
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      password,
      locale,
      intent,
    });
    if (!parsed.success) {
      setError(t('errors.VALIDATION_FAILED'));
      return;
    }
    setPending(true);
    try {
      const res = await apiFetch('/auth/register', {
        method: 'POST',
        body: parsed.data,
        schema: authResponse,
      });
      storeTokens(res.tokens);
      storeSessionUser(res.user);
      playChime();
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? t(`errors.${err.code}`) : t('errors.INTERNAL'));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div>
        <label htmlFor="fullName" className="mb-1 block text-sm font-semibold">
          {t('fullName')}
        </label>
        <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
      </div>
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-semibold">
          {t('email')}
        </label>
        <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" dir="ltr" />
      </div>
      <div>
        <label htmlFor="phone" className="mb-1 block text-sm font-semibold">
          {t('phone')}
        </label>
        <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" dir="ltr" placeholder="09xxxxxxxxx" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-semibold">
          {t('password')}
        </label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          dir="ltr"
          aria-describedby="password-hint"
          required
        />
        <p id="password-hint" className="mt-1 text-xs text-black/50">
          {t('passwordHint')}
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t('intentLabel')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {INTENTS.map((i) => (
            <label
              key={i}
              className={`cursor-pointer rounded-[var(--radius-input)] border px-3 py-2 text-center text-sm font-medium transition-colors ${
                intent === i
                  ? 'border-[var(--brand-green-a11y)] bg-[var(--brand-green-a11y)]/10 text-[var(--brand-green-a11y)]'
                  : 'border-black/15 hover:bg-black/5'
              }`}
            >
              <input
                type="radio"
                name="intent"
                value={i}
                checked={intent === i}
                onChange={() => setIntent(i)}
                className="sr-only"
              />
              {t(`intent.${i}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="rounded-[var(--radius-input)] bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? '…' : t('submitRegister')}
      </Button>

      <p className="text-sm text-black/60">
        {t('haveAccount')}{' '}
        <Link href="/login" className="font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline">
          {t('loginLink')}
        </Link>
      </p>
    </form>
  );
}