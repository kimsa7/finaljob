'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { authResponse, loginInput, mfaChallenge } from '@job1838/contracts';
import { Button, Input } from '@job1838/ui';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiClientError, apiFetch, storeSessionUser, storeTokens } from '@/lib/api';
import { playChime } from '@/lib/sound';

const loginResult = z.union([authResponse, mfaChallenge]);

export function LoginForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [totp, setTotp] = useState('');
  const [mfaNeeded, setMfaNeeded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = loginInput.safeParse({
      identifier,
      password,
      ...(mfaNeeded && totp ? { totp } : {}),
    });
    if (!parsed.success) {
      setError(t('errors.VALIDATION_FAILED'));
      return;
    }
    setPending(true);
    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: parsed.data,
        schema: loginResult,
      });
      if ('mfaRequired' in res) {
        setMfaNeeded(true);
        setError(t('errors.MFA_REQUIRED'));
        return;
      }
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
        <label htmlFor="identifier" className="mb-1 block text-sm font-semibold">
          {t('identifier')}
        </label>
        <Input
          id="identifier"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          autoComplete="username"
          dir="ltr"
          required
        />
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
          autoComplete="current-password"
          dir="ltr"
          required
        />
      </div>
      {mfaNeeded ? (
        <div>
          <label htmlFor="totp" className="mb-1 block text-sm font-semibold">
            {t('totp')}
          </label>
          <Input
            id="totp"
            value={totp}
            onChange={(e) => setTotp(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            dir="ltr"
            autoComplete="one-time-code"
            required
          />
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-[var(--radius-input)] bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? '…' : t('submitLogin')}
      </Button>

      <p className="text-sm text-black/60">
        {t('noAccount')}{' '}
        <Link href="/register" className="font-semibold text-[var(--brand-green-a11y)] underline-offset-4 hover:underline">
          {t('registerLink')}
        </Link>
      </p>
    </form>
  );
}