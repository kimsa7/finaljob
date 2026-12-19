export interface OrbitPoint {
  x: number;
  y: number;
  z: number;
}

/** Deterministic department orbit layout — pure, unit-testable. */
export function orbitLayout(count: number, radius: number): OrbitPoint[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return {
      x: Math.cos(a) * radius,
      y: Math.sin(a * 2) * 0.4,
      z: Math.sin(a) * radius,
    };
  });
}