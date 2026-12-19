'use client';

import { forwardRef, useCallback, useRef, type ButtonHTMLAttributes, type PointerEvent } from 'react';
import { cn } from '../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'dark';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  /** Ripple is on by default for primary actions; disabled for destructive contexts. */
  ripple?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-[var(--brand-green-a11y)] text-white hover:brightness-110 focus-visible:outline-[var(--brand-green-a11y)]',
  secondary:
    'bg-white text-[var(--ink-900)] border border-black/15 hover:bg-black/5 focus-visible:outline-[var(--ink-900)]',
  ghost: 'bg-transparent text-[var(--ink-900)] hover:bg-black/5 focus-visible:outline-[var(--ink-900)]',
  dark: 'bg-[var(--brand-lime)] text-[var(--navy-teal-950)] hover:brightness-105 focus-visible:outline-[var(--brand-lime)]',
};

/** One primary CTA per view; tactile emerald/lime ripple, GPU-only, reduced-motion safe. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', ripple = true, children, onPointerDown, ...props },
  ref,
) {
  const hostRef = useRef<HTMLButtonElement | null>(null);

  const spawnRipple = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(e);
      if (!ripple) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const host = hostRef.current;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const span = document.createElement('span');
      span.className = 'job1838-ripple';
      span.style.width = span.style.height = `${size}px`;
      span.style.left = `${e.clientX - rect.left - size / 2}px`;
      span.style.top = `${e.clientY - rect.top - size / 2}px`;
      host.appendChild(span);
      span.addEventListener('animationend', () => span.remove(), { once: true });
    },
    [ripple, onPointerDown],
  );

  return (
    <button
      ref={(node) => {
        hostRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      className={cn(
        'relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-[var(--radius-input)] px-5 py-2.5 text-sm font-semibold transition-[filter,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none',
        VARIANTS[variant],
        className,
      )}
      onPointerDown={spawnRipple}
      {...props}
    >
      {children}
    </button>
  );
});
