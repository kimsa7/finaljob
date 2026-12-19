'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { z } from 'zod';
import {
  allocateSplit,
  SPLIT_PARTIES,
  splitRuleInput,
  type SplitParty,
} from '@job1838/contracts';
import { Button, Card, Input } from '@job1838/ui';
import { formatMoney } from '@/lib/format';
import type { AppLocale } from '@/i18n/routing';
import { authedFetch } from '@/lib/session';
import { playChime } from '@/lib/sound';

const SCOPES = ['COURSE', 'ASSESSMENT', 'CONSULTING', 'LEGAL', 'RECRUITMENT', 'SUBSCRIPTION'] as const;

const splitRule = z.object({
  id: z.uuid(),
  scope: z.enum(SCOPES),
  entries: z.array(z.object({ party: z.enum(SPLIT_PARTIES), shareBps: z.number().int() })),
  expenseBps: z.number().int(),
  updatedAt: z.string(),
});

interface Entry {
  party: SplitParty;
  shareBps: number;
}

export default function SplitRulesPage() {
  const t = useTranslations('finance');
  const locale = useLocale() as AppLocale;
  const queryClient = useQueryClient();

  const rules = useQuery({
    queryKey: ['split-rules'],
    queryFn: () => authedFetch('/payments/split-rules', { schema: z.array(splitRule) }),
  });

  const [scope, setScope] = useState<(typeof SCOPES)[number]>('COURSE');
  const [entries, setEntries] = useState<Entry[]>([
    { party: 'INSTRUCTOR', shareBps: 6000 },
    { party: 'HQ', shareBps: 4000 },
  ]);
  const [expenseBps, setExpenseBps] = useState(0);
  const [sample, setSample] = useState(10000000);
  const [saved, setSaved] = useState(false);
  const [invalid, setInvalid] = useState(false);

  const save = useMutation({
    mutationFn: () => {
      const parsed = splitRuleInput.parse({ scope, entries, expenseBps });
      return authedFetch('/payments/split-rules', { method: 'PUT', body: parsed, schema: splitRule });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['split-rules'] });
      setSaved(true);
      setInvalid(false);
      playChime();
    },
    onError: () => setInvalid(true),
  });

  const sum = entries.reduce((s, e) => s + e.shareBps, 0);
  const preview = sum === 10000 ? allocateSplit(sample, entries, expenseBps) : null;

  function loadRule(r: z.infer<typeof splitRule>) {
    setScope(r.scope);
    setEntries(r.entries);
    setExpenseBps(r.expenseBps);
    setSaved(false);
    setInvalid(false);
  }

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-lg font-bold">{t('title')}</h2>
        <p className="mt-1 text-sm text-black/60">{t('subtitle')}</p>
        <p className="mt-1 text-xs text-black/50">{t('mfaNote')}</p>
      </div>

      {rules.data && rules.data.length === 0 ? <p className="text-sm text-black/50">{t('empty')}</p> : null}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rules.data?.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => loadRule(r)} className="w-full text-start">
              <Card className="transition-colors hover:border-[var(--brand-green-a11y)]/50">
                <p className="font-bold">{t(`scopes.${r.scope}`)}</p>
                <p className="tnum mt-1 text-xs text-black/60" dir="ltr">
                  {r.entries.map((e) => `${e.party} ${e.shareBps}`).join(' · ')}
                </p>
              </Card>
            </button>
          </li>
        ))}
      </ul>

      <Card className="border-[var(--brand-green-a11y)]/30">
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rule-scope" className="mb-1 block text-sm font-semibold">{t('scope')}</label>
              <select
                id="rule-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as (typeof SCOPES)[number])}
                className="w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3.5 py-2.5 text-sm"
              >
                {SCOPES.map((s) => (
                  <option key={s} value={s}>{t(`scopes.${s}`)}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rule-expense" className="mb-1 block text-sm font-semibold">{t('expenseBps')}</label>
              <Input
                id="rule-expense"
                type="number"
                min={0}
                max={10000}
                dir="ltr"
                value={expenseBps}
                onChange={(e) => setExpenseBps(Number(e.target.value))}
              />
            </div>
          </div>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold">{t('party')}</legend>
            {entries.map((entry, i) => (
              <div key={i} className="grid grid-cols-[1fr_120px_auto] gap-2">
                <select
                  value={entry.party}
                  onChange={(e) =>
                    setEntries((prev) => prev.map((x, idx) => (idx === i ? { ...x, party: e.target.value as SplitParty } : x)))
                  }
                  aria-label={t('party')}
                  className="rounded-[var(--radius-input)] border border-black/20 bg-white px-3 py-2 text-sm"
                >
                  {SPLIT_PARTIES.map((p) => (
                    <option key={p} value={p}>{t(`parties.${p}`)}</option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={0}
                  max={10000}
                  dir="ltr"
                  value={entry.shareBps}
                  onChange={(e) =>
                    setEntries((prev) => prev.map((x, idx) => (idx === i ? { ...x, shareBps: Number(e.target.value) } : x)))
                  }
                  aria-label={t('shareBps')}
                />
                <Button variant="ghost" ripple={false} onClick={() => setEntries((prev) => prev.filter((_, idx) => idx !== i))}>
                  ✕
                </Button>
              </div>
            ))}
            <Button
              variant="secondary"
              ripple={false}
              className="w-fit"
              onClick={() => setEntries((prev) => [...prev, { party: 'HQ', shareBps: 0 }])}
              disabled={entries.length >= 5}
            >
              {t('addEntry')}
            </Button>
          </fieldset>

          <p className={`tnum text-sm font-semibold ${sum === 10000 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`} dir="ltr">
            Σ {sum} / 10000 bps
          </p>

          <div className="rounded-[var(--radius-input)] bg-black/[0.03] p-4">
            <h3 className="text-sm font-bold">{t('preview')}</h3>
            <label htmlFor="sample-amount" className="mt-2 block text-xs text-black/60">{t('previewAmount')}</label>
            <Input
              id="sample-amount"
              type="number"
              min={1}
              dir="ltr"
              value={sample}
              onChange={(e) => setSample(Number(e.target.value))}
              className="mt-1 max-w-xs"
            />
            {preview ? (
              <ul className="tnum mt-3 grid gap-1 text-sm">
                <li className="text-black/60">
                  {t('expense')}: {formatMoney(preview.expenseMinor, 'IRR', locale)}
                </li>
                {preview.allocations.map((a) => (
                  <li key={a.party} className="flex justify-between gap-4">
                    <span>{t(`parties.${a.party as SplitParty}`)}</span>
                    <span className="font-semibold">{formatMoney(a.amountMinor, 'IRR', locale)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {invalid ? (
            <p role="alert" className="text-sm text-[var(--danger)]">{t('invalid')}</p>
          ) : null}
          {saved ? (
            <p role="status" className="text-sm font-semibold text-[var(--success)]">{t('saved')}</p>
          ) : null}

          <Button onClick={() => save.mutate()} disabled={save.isPending || sum !== 10000} className="w-fit">
            {t('saveRule')}
          </Button>
        </div>
      </Card>
    </div>
  );
}