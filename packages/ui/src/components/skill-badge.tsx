import { cn } from '../lib/cn';

/** 3-state skill verification badge — watching ≠ completion ≠ verified mastery. */
const STATES = {
  WATCHED: { fa: 'دوره مشاهده شده', en: 'Course watched', hy: 'Դիտված դասընթաց', cls: 'bg-black/5 text-black/70 border-black/15' },
  COMPLETED: { fa: 'دوره تکمیل شده', en: 'Course completed', hy: 'Ավարտված դասընթաց', cls: 'bg-[var(--info)]/10 text-[var(--info)] border-[var(--info)]/30' },
  VERIFIED: { fa: 'مهارت ارزیابی و تأیید شده', en: 'Skill evaluated & verified', hy: 'Հմտությունը գնահատված և հաստատված', cls: 'bg-[var(--brand-green-a11y)]/10 text-[var(--brand-green-a11y)] border-[var(--brand-green-a11y)]/30' },
} as const;

export function SkillBadge({
  state,
  locale,
  className,
}: {
  state: keyof typeof STATES;
  locale: 'fa' | 'en' | 'hy';
  className?: string;
}) {
  const s = STATES[state];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        s.cls,
        className,
      )}
    >
      {state === 'VERIFIED' ? <span aria-hidden>✓</span> : null}
      {s[locale]}
    </span>
  );
}
