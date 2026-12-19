import type {
  AssessmentResultPayload,
  InstrumentDefinition,
  LikertAnswer,
  ScaleBand,
  ScaleScore,
} from '@job1838/contracts';

/**
 * Deterministic, explainable scoring (PRD: no black-box psych judgments).
 * Per scale: reverse-keyed items are flipped (6 − v), mean of 1–5 values is
 * mapped to 0–100. Bands: LOW < 40 ≤ MEDIUM < 70 ≤ HIGH.
 * RIASEC additionally yields the top-3 Holland code (ties broken by the
 * instrument's scale order, so the result is stable and reproducible).
 */
export function bandOf(score: number): ScaleBand {
  if (score < 40) return 'LOW';
  if (score < 70) return 'MEDIUM';
  return 'HIGH';
}

export function scoreScale(
  def: InstrumentDefinition,
  scale: InstrumentDefinition['scales'][number],
  byItem: Map<string, number>,
): ScaleScore {
  const reverse = new Set(scale.reverse);
  let sum = 0;
  for (const itemId of scale.items) {
    const raw = byItem.get(itemId);
    if (raw === undefined) throw new Error(`missing answer for item ${itemId}`);
    sum += reverse.has(itemId) ? 6 - raw : raw;
  }
  const mean = sum / scale.items.length;
  const score = Math.round(((mean - 1) / 4) * 100);
  return { key: scale.key, label: scale.label, score, band: bandOf(score) };
}

export function computeResult(
  def: InstrumentDefinition,
  instrumentKind: string,
  answers: LikertAnswer[],
  now: Date = new Date(),
): AssessmentResultPayload {
  const byItem = new Map<string, number>();
  for (const a of answers) {
    if (byItem.has(a.itemId)) throw new Error(`duplicate answer for item ${a.itemId}`);
    byItem.set(a.itemId, a.value);
  }
  const expected = new Set(def.items.map((i) => i.id));
  for (const id of byItem.keys()) {
    if (!expected.has(id)) throw new Error(`unknown item ${id}`);
  }
  if (byItem.size !== expected.size) throw new Error('all items must be answered');

  const scales = def.scales.map((s) => scoreScale(def, s, byItem));

  const payload: AssessmentResultPayload = {
    instrumentKind,
    instrumentVersion: def.version,
    output: def.output,
    scales,
    disclaimer: def.disclaimer,
    computedAt: now.toISOString(),
  };

  if (def.output === 'holland') {
    const ranked = [...scales].sort((a, b) => b.score - a.score);
    payload.hollandCode = ranked.slice(0, 3).map((s) => s.key).join('');
    payload.careerSuggestions = ranked
      .slice(0, 3)
      .map((s) => def.scales.find((d) => d.key === s.key)?.careers)
      .filter((c): c is NonNullable<typeof c> => c !== undefined);
  }

  return payload;
}