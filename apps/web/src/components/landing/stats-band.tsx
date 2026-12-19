'use client';

import { useEffect, useMemo, useRef } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';

/** Honest structural facts only — never fabricated user counts (ethical red lines). */
const ITEMS = [
  { key: 'departments', value: 5 },
  { key: 'schools', value: 7 },
  { key: 'stages', value: 6 },
  { key: 'states', value: 3 },
] as const;

function Counter({ value, locale }: { value: number; locale: AppLocale }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduced = useReducedMotion();
  const mv = useMotionValue(0);
  const numerals = useMemo(
    () =>
      new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : locale === 'hy' ? 'hy-AM' : 'en-US'),
    [locale],
  );
  const text = useTransform(mv, (v) => numerals.format(Math.round(v)));

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: 1.2, ease: 'easeOut' });
    return () => controls.stop();
  }, [inView, reduced, value, mv]);

  return <motion.span ref={ref}>{text}</motion.span>;
}

/** Animated KPI band — counters run once when entering the viewport. */
export function StatsBand() {
  const t = useTranslations('stats');
  const locale = useLocale() as AppLocale;

  return (
    <section
      className="surface-dark bg-[var(--navy-teal-900)] text-[var(--ink-on-dark)]"
      aria-label={t('title')}
    >
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4">
        {ITEMS.map((item) => (
          <div key={item.key} className="flex flex-col text-center">
            <dt className="order-2 mt-1 text-sm text-white/65">{t(item.key)}</dt>
            <dd className="tnum order-1 text-4xl font-extrabold text-[var(--brand-lime)]">
              <Counter value={item.value} locale={locale} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}