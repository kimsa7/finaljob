'use client';

import { useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';

const STAGES = ['discover', 'assess', 'develop', 'connect', 'employ', 'grow'] as const;
type Stage = (typeof STAGES)[number];

/** Stage-synced micro-visualizations (stroke icons, GPU transform/opacity only). */
const ICONS: Record<Stage, React.ReactNode> = {
  discover: (
    <>
      <circle cx="10" cy="10" r="5.5" />
      <path d="m14.5 14.5 5 5" />
    </>
  ),
  assess: (
    <>
      <rect x="4" y="3.5" width="16" height="17" rx="2" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  develop: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21Z" />
      <path d="M4 18.5V5.5M8 7.5h8" />
    </>
  ),
  connect: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="12" r="2.5" />
      <path d="M8.5 12h7" />
    </>
  ),
  employ: (
    <>
      <rect x="3.5" y="8" width="17" height="11.5" rx="2" />
      <path d="M9 8V6.5A2.5 2.5 0 0 1 11.5 4h1A2.5 2.5 0 0 1 15 6.5V8M3.5 13h17" />
    </>
  ),
  grow: (
    <>
      <path d="M4 19 18 5" />
      <path d="M10.5 5H18v7.5" />
    </>
  ),
};

/**
 * Scroll-driven lifecycle narrative (blueprint §6C): an SVG connector draws
 * itself with scroll progress while stages activate in sequence with
 * stage-synced micro-visualizations. Reduced motion → fully drawn, all active.
 */
export function Lifecycle() {
  const t = useTranslations('lifecycle');
  const locale = useLocale() as AppLocale;
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const [active, setActive] = useState(0);

  useMotionValueEvent(progress, 'change', (v) => {
    setActive(Math.max(0, Math.min(STAGES.length - 1, Math.floor(v * STAGES.length))));
  });

  const numerals = new Intl.NumberFormat(
    locale === 'fa' ? 'fa-IR' : locale === 'hy' ? 'hy-AM' : 'en-US',
  );

  return (
    <section
      ref={ref}
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
      aria-labelledby="lifecycle-title"
    >
      <h2 id="lifecycle-title" className="text-2xl font-extrabold sm:text-3xl">
        {t('title')}
      </h2>
      <p className="mt-2 text-black/60">{t('subtitle')}</p>

      <div className="relative mt-10">
        {/* Scroll-drawn connector (mirrored in RTL so stage 1 starts at the right). */}
        <svg
          aria-hidden
          viewBox="0 0 1000 8"
          preserveAspectRatio="none"
          className="absolute inset-x-8 top-5 hidden h-2 w-[calc(100%-4rem)] lg:block"
          style={locale === 'fa' ? { transform: 'scaleX(-1)' } : undefined}
        >
          <path
            d="M4 4 H996"
            stroke="currentColor"
            className="text-black/10"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <motion.path
            d="M4 4 H996"
            stroke="var(--brand-green-a11y)"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            style={{ pathLength: reduced ? 1 : progress }}
          />
        </svg>

        <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-6 lg:gap-4">
          {STAGES.map((stage, i) => {
            const isActive = reduced || i <= active;
            return (
              <motion.li
                key={stage}
                initial={false}
                animate={{ opacity: isActive ? 1 : 0.4, y: isActive ? 0 : 10 }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center"
              >
                <span className="relative z-10 shrink-0">
                  {i === active && !reduced && (
                    <span
                      aria-hidden
                      className="absolute inset-0 rounded-full bg-[var(--brand-green-a11y)]/40 motion-safe:animate-ping"
                    />
                  )}
                  <span
                    className="tnum relative grid size-10 place-items-center rounded-full text-sm font-bold text-white transition-colors"
                    style={{ backgroundColor: isActive ? 'var(--brand-green-a11y)' : '#9ca3af' }}
                  >
                    {numerals.format(i + 1)}
                  </span>
                </span>
                <div>
                  <motion.svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    initial={false}
                    animate={{ scale: isActive ? 1 : 0.85, opacity: isActive ? 1 : 0.45 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                    className="mb-1 size-6 text-[var(--brand-green-a11y)] lg:mx-auto"
                  >
                    {ICONS[stage]}
                  </motion.svg>
                  <h3 className="font-bold">{t(`stages.${stage}.name`)}</h3>
                  <p className="mt-1 text-sm text-black/60">{t(`stages.${stage}.desc`)}</p>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}