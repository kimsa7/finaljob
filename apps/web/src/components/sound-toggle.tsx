'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { isSoundEnabled, playTap, setSoundEnabled, subscribeSound } from '@/lib/sound';

/** Sound is OFF by default (workplace-safe); preference persists via localStorage. */
export function SoundToggle() {
  const t = useTranslations('nav');
  const on = useSyncExternalStore(subscribeSound, isSoundEnabled, () => false);

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        setSoundEnabled(!on);
        if (!on) playTap();
      }}
      className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-medium text-[var(--ink-on-dark)] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)]"
    >
      {on ? t('soundOn') : t('soundOff')}
    </button>
  );
}