'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import {
  resume,
  resumeCreateInput,
  type Resume,
  type ResumeSection,
} from '@job1838/contracts';
import { Button, Card, Input } from '@job1838/ui';
import { authedFetch } from '@/lib/session';
import { playChime, playTap } from '@/lib/sound';

const SECTION_KINDS = ['EXPERIENCE', 'EDUCATION', 'SKILL', 'CERTIFICATE', 'PROJECT', 'LANGUAGE'] as const;

function emptySection(): ResumeSection {
  return { kind: 'EXPERIENCE', title: '', organization: null, startDate: null, endDate: null, description: null };
}

export default function ResumesPage() {
  const t = useTranslations('portal');
  const queryClient = useQueryClient();
  const resumes = useQuery({
    queryKey: ['my-resumes'],
    queryFn: () => authedFetch('/resumes', { schema: z.array(resume) }),
  });

  const [editing, setEditing] = useState<Resume | 'new' | null>(null);
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [sections, setSections] = useState<ResumeSection[]>([]);
  const [saved, setSaved] = useState(false);

  function openEditor(r: Resume | 'new') {
    setEditing(r);
    setSaved(false);
    if (r === 'new') {
      setName('');
      setHeadline('');
      setIsDefault(false);
      setSections([emptySection()]);
    } else {
      setName(r.name);
      setHeadline(r.headline ?? '');
      setIsDefault(r.isDefault);
      setSections(r.sections.length > 0 ? r.sections : [emptySection()]);
    }
  }

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name,
        headline: headline || null,
        isDefault,
        sections: sections.filter((s) => s.title.trim().length > 0),
      };
      const parsed = resumeCreateInput.parse(body);
      if (editing === 'new') {
        return authedFetch('/resumes', { method: 'POST', body: parsed, schema: resume });
      }
      return authedFetch(`/resumes/${(editing as Resume).id}`, { method: 'PATCH', body: parsed, schema: resume });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-resumes'] });
      setEditing(null);
      setSaved(true);
      playChime();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => authedFetch(`/resumes/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-resumes'] });
      playTap();
    },
  });

  function updateSection(i: number, patch: Partial<ResumeSection>) {
    setSections((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">{t('resumes')}</h2>
        <Button onClick={() => openEditor('new')} className="w-fit">
          {t('resumeNew')}
        </Button>
      </div>

      {saved ? (
        <p role="status" className="text-sm font-semibold text-[var(--success)]">
          {t('resumeSaved')}
        </p>
      ) : null}

      {resumes.data && resumes.data.length === 0 && editing === null ? (
        <p className="text-sm text-black/50">{t('resumeEmpty')}</p>
      ) : null}

      <ul className="grid gap-3">
        {resumes.data?.map((r) => (
          <li key={r.id}>
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  {r.name}
                  {r.isDefault ? (
                    <span className="ms-2 rounded-full bg-[var(--brand-green-a11y)]/10 px-2 py-0.5 text-xs font-semibold text-[var(--brand-green-a11y)]">
                      {t('resumeDefault')}
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-sm text-black/60">{r.headline ?? ''}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" ripple={false} onClick={() => openEditor(r)}>
                  {t('edit')}
                </Button>
                <Button variant="ghost" ripple={false} onClick={() => remove.mutate(r.id)}>
                  {t('delete')}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      {editing !== null ? (
        <Card className="border-[var(--brand-green-a11y)]/30">
          <h3 className="font-bold">{editing === 'new' ? t('resumeNew') : t('edit')}</h3>
          <div className="mt-4 grid gap-4">
            <div>
              <label htmlFor="resume-name" className="mb-1 block text-sm font-semibold">
                {t('resumeName')}
              </label>
              <Input id="resume-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
            </div>
            <div>
              <label htmlFor="resume-headline" className="mb-1 block text-sm font-semibold">
                {t('resumeHeadline')}
              </label>
              <Input id="resume-headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={200} />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
              {t('resumeDefault')}
            </label>

            <fieldset className="grid gap-3">
              <legend className="text-sm font-semibold">{t('resumeSections')}</legend>
              {sections.map((s, i) => (
                <div key={i} className="grid gap-2 rounded-[var(--radius-input)] border border-black/10 p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      value={s.kind}
                      onChange={(e) => updateSection(i, { kind: e.target.value as ResumeSection['kind'] })}
                      aria-label={t('sectionTitle')}
                      className="rounded-[var(--radius-input)] border border-black/20 bg-white px-3 py-2 text-sm"
                    >
                      {SECTION_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {t(`sectionKinds.${k}`)}
                        </option>
                      ))}
                    </select>
                    <Input
                      value={s.title}
                      onChange={(e) => updateSection(i, { title: e.target.value })}
                      placeholder={t('sectionTitle')}
                      aria-label={t('sectionTitle')}
                      maxLength={200}
                    />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Input
                      value={s.organization ?? ''}
                      onChange={(e) => updateSection(i, { organization: e.target.value || null })}
                      placeholder={t('sectionOrg')}
                      aria-label={t('sectionOrg')}
                    />
                    <Input
                      value={s.startDate ?? ''}
                      onChange={(e) => updateSection(i, { startDate: e.target.value || null })}
                      placeholder={t('sectionStart')}
                      aria-label={t('sectionStart')}
                      dir="ltr"
                    />
                    <Input
                      value={s.endDate ?? ''}
                      onChange={(e) => updateSection(i, { endDate: e.target.value || null })}
                      placeholder={t('sectionEnd')}
                      aria-label={t('sectionEnd')}
                      dir="ltr"
                    />
                  </div>
                  <textarea
                    value={s.description ?? ''}
                    onChange={(e) => updateSection(i, { description: e.target.value || null })}
                    placeholder={t('sectionDesc')}
                    aria-label={t('sectionDesc')}
                    rows={2}
                    maxLength={4000}
                    className="w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3 py-2 text-sm"
                  />
                  <Button variant="ghost" ripple={false} className="w-fit" onClick={() => setSections((prev) => prev.filter((_, idx) => idx !== i))}>
                    {t('delete')}
                  </Button>
                </div>
              ))}
              <Button variant="secondary" ripple={false} className="w-fit" onClick={() => setSections((prev) => [...prev, emptySection()])}>
                {t('addSection')}
              </Button>
            </fieldset>

            {save.error ? (
              <p role="alert" className="text-sm text-[var(--danger)]">
                {t('signInRequired')}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Button onClick={() => save.mutate()} disabled={save.isPending || name.trim().length === 0}>
                {t('save')}
              </Button>
              <Button variant="ghost" ripple={false} onClick={() => setEditing(null)}>
                {t('close')}
              </Button>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  );
}