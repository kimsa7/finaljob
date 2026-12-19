import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'w-full rounded-[var(--radius-input)] border border-black/20 bg-white px-3.5 py-2.5 text-sm text-[var(--ink-900)] placeholder:text-black/40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--brand-green-a11y)]',
          className,
        )}
        {...props}
      />
    );
  },
);
