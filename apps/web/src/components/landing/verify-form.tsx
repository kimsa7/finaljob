'use client';

import { useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Button, Input } from '@job1838/ui';
import { useRouter } from '@/i18n/navigation';
import { playTap } from '@/lib/sound';

export function VerifyForm() {
  const t = useTranslations('verify');
  const router = useRouter();
  const [code, setCode] = useState('');

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 4) return;
    playTap();
    router.push(`/verify/${encodeURIComponent(trimmed)}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-md gap-2">
      <Input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder={t('placeholder')}
        aria-label={t('placeholder')}
        minLength={4}
        required
        dir="ltr"
        className="text-center"
      />
      <Button type="submit" className="shrink-0">
        {t('cta')}
      </Button>
    </form>
  );
}