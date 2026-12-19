'use client';

import { useCallback, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';
import { formatDate, formatNumber } from '@/lib/format';
import { playWhoosh } from '@/lib/sound';

const SAMPLE_ID = 'J1838-SAMPLE-0001';

/** Origin never changes during a page lifetime — read it as an external store. */
const noopSubscribe = () => () => {};

/**
 * Interactive holographic certificate (blueprint §6B): magnetic tilt ±8°,
 * spring flip to the QR verification back, gold/emerald foil sheen.
 * Clearly marked as a sample — honest social proof only.
 */
export function CertificateCard() {
  const t = useTranslations('certificate');
  const tv = useTranslations('verify');
  const locale = useLocale() as AppLocale;
  const reduced = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => '',
  );
  const tiltRef = useRef<HTMLDivElement>(null);

  const verifyUrl = `${origin}/${locale}/verify/${SAMPLE_ID}`;

  const onMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const el = tiltRef.current;
      if (!el || reduced) return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.transform = `perspective(1200px) rotateX(${(-py * 8).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg)`;
    },
    [reduced],
  );

  const onLeave = useCallback(() => {
    if (tiltRef.current) tiltRef.current.style.transform = '';
  }, []);

  const flip = () => {
    setFlipped((f) => !f);
    playWhoosh();
  };

  return (
    <div className="w-full max-w-md">
      <div
        ref={tiltRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative aspect-[8/5] w-full transition-transform duration-150 will-change-transform"
      >
        <motion.div
          className="preserve-3d relative size-full"
          initial={false}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 26 }}
        >
          {/* Front — credentials with gold/emerald foil sheen */}
          <div
            className="backface-hidden absolute inset-0 overflow-hidden rounded-[var(--radius-card)] border border-[var(--gold-500)]/60 bg-[var(--navy-teal-950)] p-5 text-[var(--ink-on-dark)]"
            style={{ boxShadow: '0 0 44px -16px var(--gold-500)' }}
          >
            {!reduced && (
              <span
                aria-hidden
                className="cert-sheen pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[var(--brand-lime)]/15 to-transparent"
              />
            )}
            <div className="flex items-start justify-between">
              <p className="text-lg font-extrabold">
                JOB<span className="text-[var(--brand-lime)]">1838</span>
                <span className="align-super text-[9px]">®</span>
              </p>
              <span className="rounded-full border border-[var(--gold-500)]/70 px-2 py-0.5 text-[10px] font-bold text-[var(--gold-500)]">
                {t('sample')}
              </span>
            </div>
            <p className="mt-1 text-[11px] tracking-wide text-white/50">{t('title')}</p>
            <p className="mt-3 text-xl font-extrabold">{t('name')}</p>
            <p className="text-sm text-white/75">{t('courseName')}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-white/70">
              <div>
                <dt className="inline font-semibold text-white/45">{t('duration')}: </dt>
                <dd className="tnum inline">
                  {formatNumber(40, locale)} {t('hours')}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold text-white/45">{t('score')}: </dt>
                <dd className="tnum inline">
                  {formatNumber(92, locale)} / {formatNumber(100, locale)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="inline font-semibold text-white/45">{t('issued')}: </dt>
                <dd className="inline">{formatDate('2026-12-01', locale)}</dd>
              </div>
            </dl>
            <p className="absolute bottom-4 start-5 text-[10px] text-white/50">
              {t('id')}: <span className="tnum">{SAMPLE_ID}</span>
            </p>
            <div className="absolute bottom-4 end-5 grid size-12 place-items-center rounded-full border-2 border-[var(--gold-500)]/80 p-1 text-center text-[8px] font-bold leading-tight text-[var(--gold-500)]">
              {t('seal')}
            </div>
          </div>

          {/* Back — QR + public verification metadata */}
          <div
            className="backface-hidden absolute inset-0 flex items-center gap-4 rounded-[var(--radius-card)] border border-[var(--gold-500)]/60 bg-white p-5 text-[var(--ink-900)]"
            style={{ transform: 'rotateY(180deg)' }}
          >
            <div className="shrink-0 rounded-lg border border-black/10 p-2">
              <QRCodeSVG value={verifyUrl} size={112} fgColor="#00171f" bgColor="#ffffff" level="M" />
            </div>
            <div className="min-w-0 text-xs">
              <p className="font-bold">{t('backTitle')}</p>
              <p className="mt-1 text-black/60">{t('scan')}</p>
              <p className="mt-1 break-all font-mono text-[10px] text-[var(--brand-green-a11y)]">
                {verifyUrl}
              </p>
              <p className="mt-2 text-[10px] text-black/50">{t('openBadges')}</p>
              <p className="mt-1 text-[10px] text-black/50">{tv('disclaimer')}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <button
        type="button"
        onClick={flip}
        aria-pressed={flipped}
        className="mt-3 w-full rounded-[var(--radius-input)] border border-[var(--gold-500)]/60 px-4 py-2 text-sm font-bold text-[var(--ink-900)] transition-colors hover:bg-[var(--gold-500)]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold-500)]"
      >
        {t('flip')}
      </button>
      <p className="mt-2 text-xs text-black/50">{t('sampleNote')}</p>
    </div>
  );
}