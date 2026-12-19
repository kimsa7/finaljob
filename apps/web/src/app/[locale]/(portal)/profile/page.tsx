'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { updateProfileInput, userProfile, type UserProfile } from '@job1838/contracts';
import { Button, Card, Input } from '@job1838/ui';
import { ApiClientError } from '@/lib/api';
import { authedFetch, useSession } from '@/lib/session';
import { playChime } from '@/lib/sound';

export default function ProfilePage() {
  const t = useTranslations('portal');
  const at = useTranslations('auth');
  const session = useSession();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);

  const mutation = useMutation({
    mutationFn: (input: unknown) =>
      authedFetch('/me', { method: 'PATCH', body: input, schema: userProfile }),
    onSuccess: (profile) => {
      queryClient.setQueryData(['session'], profile);
      setSaved(true);
      playChime();
    },
  });

  if (!session.data) return null;
  const p: UserProfile = session.data;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const fd = new FormData(e.currentTarget);
    const parsed = updateProfileInput.safeParse({
      fullName: String(fd.get('fullName') ?? ''),
      headline: String(fd.get('headline') ?? '') || null,
      city: String(fd.get('city') ?? '') || null,
      about: String(fd.get('about') ?? '') || null,
    });
    if (!parsed.success) return;
    mutation.mutate(parsed.data);
  }

  return (
    <Card className="max-w-2xl">
      <h2 className="text-lg font-bold">{t('profile')}</h2>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <div>
          <label htmlFor="fullName" className="mb-1 block text-sm font-semibold">
            {at('fullName')}
          </label>
          <Input id="fullName" name="fullName" defaultValue={p.fullName} required />
        </div>
        <div>
          <label htmlFor="headline" className="mb-1 block text-sm font-semibold">
            {t('headline')}
          </label>
          <Input id="headline" name="headline" defaultValue={p.headline ?? ''} maxLength={200} />
        </div>
        <div>
          <label htmlFor="city" className="mb-1 block text-sm font-semibold">
            {t('city')}
          </label>
          <Input id="city" name="city" defaultValue={p.city ?? ''} maxLength={80} />
        </div>
        <div>
          <label htmlFor="about" className="mb-1 block text-sm font-semibold">
            {t('about')}
          </label>
          <textarea
            id="about"
            name="about"
            defaultValue={p.about ?? ''}
            maxLength={4000}
            rows={5}
            className="w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--brand-green-a11y)]"
          />
        </div>

        {mutation.error ? (
          <p role="alert" className="text-sm text-[var(--danger)]">
            {mutation.error instanceof ApiClientError ? at(`errors.${mutation.error.code}`) : at('errors.INTERNAL')}
          </p>
        ) : null}
        {saved ? (
          <p role="status" className="text-sm font-semibold text-[var(--success)]">
            {t('profileSaved')}
          </p>
        ) : null}

        <Button type="submit" disabled={mutation.isPending} className="w-fit">
          {t('save')}
        </Button>
      </form>
    </Card>
  );
}