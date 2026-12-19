import { cn } from '@job1838/ui';

/** JOB neutral + 1838 lime — the locked brand mark. */
export function BrandMark({ className, onDark = true }: { className?: string; onDark?: boolean }) {
  return (
    <span className={cn('font-extrabold tracking-tight', className)} dir="ltr">
      <span className={onDark ? 'text-[var(--ink-on-dark)]' : 'text-[var(--ink-900)]'}>JOB</span>
      <span className="text-[var(--brand-lime)]">1838</span>
      <span className={cn('align-super text-[0.55em]', onDark ? 'text-[var(--ink-on-dark)]' : 'text-[var(--ink-900)]')}>
        ®
      </span>
    </span>
  );
}