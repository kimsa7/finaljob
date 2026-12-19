import { describe, expect, it } from 'vitest';
import { orbitLayout } from '../src/layout';

describe('orbitLayout', () => {
  it('places five departments on the orbit', () => {
    const pts = orbitLayout(5, 2.7);
    expect(pts).toHaveLength(5);
    for (const p of pts) {
      expect(Math.hypot(p.x, p.z)).toBeCloseTo(2.7, 5);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(0.4);
    }
  });

  it('is deterministic and evenly spaced', () => {
    const a = orbitLayout(5, 2.7);
    const b = orbitLayout(5, 2.7);
    expect(a).toEqual(b);
    const angles = a.map((p) => Math.atan2(p.z, p.x));
    const tau = Math.PI * 2;
    const gaps = angles.slice(1).map((ang, i) => (((ang - (angles[i] ?? 0)) % tau) + tau) % tau);
    for (const g of gaps) expect(g).toBeCloseTo(tau / 5, 5);
  });
});