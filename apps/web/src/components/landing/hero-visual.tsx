'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { EcosystemSvg } from '@/components/landing/ecosystem-svg';
import { playTap } from '@/lib/sound';

/** Code-split WebGL — never in the initial bundle, never SSR (blueprint §6B). */
const EcosystemScene = dynamic(() => import('@job1838/three').then((m) => m.EcosystemScene), {
  ssr: false,
});

const NODES = [
  { key: 'industry', color: '#14b8a6' },
  { key: 'assessment', color: '#89e14d' },
  { key: 'consulting', color: '#f59e0b' },
  { key: 'legal', color: '#06b6d4' },
  { key: 'academy', color: '#8b5cf6' },
] as const;

type DeptKey = (typeof NODES)[number]['key'];

/** Low-power / reduced-motion / saveData devices keep the razor-sharp SVG. */
function canRender3D(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  return true;
}

/**
 * Hero visual: hand-crafted brand-motif vector poster + interactive 3D
 * ecosystem that mounts only when scrolled into view. The SVG network layer
 * fades out once the scene is ready; the landscape stays as backdrop.
 * Headline remains the LCP element.
 */
export function HeroVisual() {
  const t = useTranslations();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [mount3D, setMount3D] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<DeptKey | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !canRender3D()) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMount3D(true);
          io.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const select = (key: DeptKey) => {
    setActive(key);
    playTap();
  };

  return (
    <div className="w-full max-w-lg">
      <div
        ref={wrapRef}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-hero)]"
      >
        {/* Brand-motif vector poster: instant, LCP-safe; landscape stays under the 3D scene. */}
        <div className="absolute inset-0 grid place-items-center">
          <EcosystemSvg label={t('hero.fallbackAlt')} hideNetwork={ready} />
        </div>
        {mount3D && (
          <div
            aria-hidden
            className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
          >
            <EcosystemScene
              nodes={[...NODES]}
              activeKey={active}
              onSelect={(k) => select(k as DeptKey)}
              onReady={() => setReady(true)}
            />
          </div>
        )}
      </div>

      <p className="mt-3 text-center text-xs text-white/50">{t('hero.interact')}</p>
      <div
        className="mt-2 flex flex-wrap justify-center gap-2"
        role="group"
        aria-label={t('departments.title')}
      >
        {NODES.map((n) => (
          <button
            key={n.key}
            type="button"
            aria-pressed={active === n.key}
            onClick={() => select(n.key)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-lime)] ${
              active === n.key ? 'text-[var(--navy-teal-950)]' : 'text-white/80 hover:text-white'
            }`}
            style={{
              borderColor: `${n.color}88`,
              backgroundColor: active === n.key ? n.color : `${n.color}1f`,
            }}
          >
            {t(`departments.items.${n.key}.name`)}
          </button>
        ))}
      </div>
      <p className="mt-3 min-h-12 text-center text-sm leading-relaxed text-white/70" aria-live="polite">
        {active ? t(`departments.items.${active}.desc`) : ''}
      </p>
    </div>
  );
}