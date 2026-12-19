import { cn } from '../lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('job1838-skeleton rounded-[var(--radius-input)]', className)} />;
}
