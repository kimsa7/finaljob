import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/lib/contrast';

/** WCAG 2.2 AA gate for every text/surface token pair used in the product. */
describe('design token contrast (WCAG 2.2 AA ≥ 4.5:1)', () => {
  const pairs: [string, string, string][] = [
    ['body on white', '#111827', '#FFFFFF'],
    ['body on cream', '#111827', '#FAF7F2'],
    ['primary CTA text on accessible green', '#FFFFFF', '#1E7E34'],
    ['accessible green link on white', '#1E7E34', '#FFFFFF'],
    ['accessible green link on cream', '#1E7E34', '#FAF7F2'],
    ['text on dark hero', '#E6EDF3', '#00171F'],
    ['lime brand on dark hero', '#89E14D', '#00171F'],
    ['dark text on lime CTA', '#00171F', '#75D859'],
    ['gold prestige on dark', '#C9A227', '#00171F'],
    ['success on white', '#047857', '#FFFFFF'],
    ['danger on white', '#DC2626', '#FFFFFF'],
    ['info on white', '#0369A1', '#FFFFFF'],
  ];

  for (const [name, fg, bg] of pairs) {
    it(`${name} ≥ 4.5:1`, () => {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('warn color is reserved for large text/icons (≥3:1)', () => {
    expect(contrastRatio('#D97706', '#FFFFFF')).toBeGreaterThanOrEqual(3);
  });
});
