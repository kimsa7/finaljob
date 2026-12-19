import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-card)] bg-white border border-black/10 p-6 text-[var(--ink-900)]',
        className,
      )}
      {...props}
    />
  );
}
