'use client';

import { useCallback, useRef, type PointerEvent } from 'react';

/**
 * Magnetic 3D tilt card — ±6° max, GPU transform only, specular glow border.
 * Disabled under prefers-reduced-motion (blueprint §6B).
 */
export function DepartmentCard({
  name,
  desc,
  fill,
  glow,
}: {
  name: string;
  desc: string;
  fill: string;
  glow: string;
}) {
  const ref = useRef<HTMLElement | null>(null);

  const onMove = useCallback((e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-py * 12).toFixed(2)}deg) rotateY(${(px * 12).toFixed(2)}deg)`;
  }, []);

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (el) el.style.transform = '';
  }, []);

  return (
    <article
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="rounded-[var(--radius-card)] border p-6 text-[var(--ink-on-dark)] transition-transform duration-150 will-change-transform"
      style={{
        backgroundColor: fill,
        borderColor: `${glow}66`,
        boxShadow: `0 0 34px -14px ${glow}`,
      }}
    >
      <span aria-hidden className="mb-4 block size-3 rounded-full" style={{ backgroundColor: glow }} />
      <h3 className="text-lg font-bold">{name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-white/70">{desc}</p>
    </article>
  );
}