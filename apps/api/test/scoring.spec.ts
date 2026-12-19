import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition, LikertAnswer } from '@job1838/contracts';
import { bandOf, computeResult, scoreScale } from '../src/assessments/scoring.js';

const L = (s: string) => ({ fa: s, en: s, hy: s });

function bigfiveDef(): InstrumentDefinition {
  return {
    version: 1,
    output: 'bigfive',
    likert: {
      min: 1,
      max: 5,
      labels: { fa: ['۱', '۲', '۳', '۴', '۵'], en: ['1', '2', '3', '4', '5'], hy: ['1', '2', '3', '4', '5'] },
    },
    disclaimer: L('non-clinical'),
    items: [1, 2, 3, 4, 5].map((i) => ({ id: `i${i}`, text: L(`item ${i}`) })),
    scales: [
      { key: 'A', label: L('Scale A'), items: ['i1', 'i2', 'i3'], reverse: ['i2'] },
      { key: 'B', label: L('Scale B'), items: ['i4', 'i5'], reverse: [] },
    ],
  };
}

function answers(values: Record<string, number>): LikertAnswer[] {
  return Object.entries(values).map(([itemId, value]) => ({ itemId, value }));
}

describe('scoring engine', () => {
  it('band boundaries are exact: <40 LOW, <70 MEDIUM, else HIGH', () => {
    expect(bandOf(0)).toBe('LOW');
    expect(bandOf(39)).toBe('LOW');
    expect(bandOf(40)).toBe('MEDIUM');
    expect(bandOf(69)).toBe('MEDIUM');
    expect(bandOf(70)).toBe('HIGH');
    expect(bandOf(100)).toBe('HIGH');
  });

  it('maps all-1 to 0 and all-5 to 100, flipping reverse-keyed items', () => {
    const def = bigfiveDef();
    const low = computeResult(def, 'IPIP_BIG5', answers({ i1: 1, i2: 5, i3: 1, i4: 1, i5: 1 }));
    // i2 is reverse-keyed: raw 5 → 1, so scale A is all-1 → 0.
    expect(low.scales.find((s) => s.key === 'A')?.score).toBe(0);
    expect(low.scales.find((s) => s.key === 'B')?.score).toBe(0);

    const high = computeResult(def, 'IPIP_BIG5', answers({ i1: 5, i2: 1, i3: 5, i4: 5, i5: 5 }));
    expect(high.scales.find((s) => s.key === 'A')?.score).toBe(100);
    expect(high.scales.find((s) => s.key === 'B')?.band).toBe('HIGH');
  });

  it('rejects missing, duplicate and unknown answers', () => {
    const def = bigfiveDef();
    expect(() => computeResult(def, 'X', answers({ i1: 3 }))).toThrow(/all items/);
    expect(() =>
      computeResult(def, 'X', answers({ i1: 3, i2: 3, i3: 3, i4: 3, i5: 3, i6: 3 })),
    ).toThrow(/unknown item/);
    const dup: LikertAnswer[] = [
      ...answers({ i1: 3, i2: 3, i3: 3, i4: 3, i5: 3 }),
      { itemId: 'i1', value: 4 },
    ];
    expect(() => computeResult(def, 'X', dup)).toThrow(/duplicate/);
  });

  it('scoreScale throws on a missing item answer', () => {
    const def = bigfiveDef();
    const scale = def.scales[0];
    expect(scale).toBeDefined();
    expect(() => scoreScale(def, scale!, new Map([['i1', 3]]))).toThrow(/missing answer/);
  });

  it('RIASEC yields a stable top-3 Holland code with career suggestions', () => {
    const def: InstrumentDefinition = {
      ...bigfiveDef(),
      output: 'holland',
      items: [1, 2, 3, 4, 5, 6].map((i) => ({ id: `i${i}`, text: L(`item ${i}`) })),
      scales: [
        { key: 'R', label: L('Realistic'), items: ['i1', 'i2'], reverse: [], careers: L('engineering') },
        { key: 'I', label: L('Investigative'), items: ['i3', 'i4'], reverse: [], careers: L('research') },
        { key: 'A', label: L('Artistic'), items: ['i5', 'i6'], reverse: [], careers: L('design') },
      ],
    };
    const result = computeResult(
      def,
      'RIASEC',
      answers({ i1: 5, i2: 5, i3: 4, i4: 4, i5: 1, i6: 1 }),
    );
    expect(result.hollandCode).toBe('RIA');
    expect(result.careerSuggestions?.map((c) => c.en)).toEqual(['engineering', 'research', 'design']);
    // Deterministic: identical answers → identical payload (except timestamp).
    const again = computeResult(def, 'RIASEC', answers({ i1: 5, i2: 5, i3: 4, i4: 4, i5: 1, i6: 1 }));
    expect(again.hollandCode).toBe(result.hollandCode);
    expect(again.scales).toEqual(result.scales);
  });

  it('Holland ties break by instrument scale order (reproducible)', () => {
    const def: InstrumentDefinition = {
      ...bigfiveDef(),
      output: 'holland',
      items: [1, 2, 3, 4, 5, 6].map((i) => ({ id: `i${i}`, text: L(`item ${i}`) })),
      scales: [
        { key: 'S', label: L('Social'), items: ['i1', 'i2'], reverse: [] },
        { key: 'E', label: L('Enterprising'), items: ['i3', 'i4'], reverse: [] },
        { key: 'C', label: L('Conventional'), items: ['i5', 'i6'], reverse: [] },
      ],
    };
    const result = computeResult(def, 'RIASEC', answers({ i1: 3, i2: 3, i3: 3, i4: 3, i5: 3, i6: 3 }));
    expect(result.hollandCode).toBe('SEC');
  });
});