/**
 * Deterministic hashed bag-of-words embedding — the Phase 1 matching stub.
 *
 * The real multilingual embedding model ships with the 1838 Intelligence
 * Engine (Phase 5, Python sidecar). Until then this vector gives the kNN leg
 * of hybrid search a stable, reproducible signal: identical text → identical
 * vector, shared vocabulary → higher cosine similarity. It is NOT semantic
 * (no cross-language synonym understanding); BM25 carries lexical matching.
 */
export const EMBEDDING_DIM = 256;

/** Normalize Persian/Arabic script variants so ي/ك and ی/ک hash identically. */
export function normalizeForEmbedding(text: string): string {
  return text
    .toLowerCase()
    .replace(/\u064A/g, '\u06CC') // Arabic yeh → Persian yeh
    .replace(/\u0643/g, '\u06A9') // Arabic kaf → Persian keheh
    .replace(/[\u064B-\u0652\u0670]/g, '') // diacritics
    .replace(/[\u200C\u200E\u200F]/g, ' ') // ZWNJ / LRM / RLM → space
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(text: string): string[] {
  return normalizeForEmbedding(text).match(/\p{L}[\p{L}\p{N}]*/gu) ?? [];
}

/** FNV-1a — fast, stable, good enough bucket distribution for a stub. */
function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * L2-normalized 256-dim vector: unigrams (sublinear tf) + bigrams (half weight).
 * Empty input → zero vector (kNN still runs; BM25 decides).
 */
export function embed(text: string): number[] {
  const tokens = tokenize(text);
  const vec = new Array<number>(EMBEDDING_DIM).fill(0);
  if (tokens.length === 0) return vec;

  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  for (const [term, count] of tf) {
    const bucket = fnv1a(term) % EMBEDDING_DIM;
    vec[bucket] = (vec[bucket] ?? 0) + 1 + Math.log(count);
  }
  for (let i = 0; i + 1 < tokens.length; i++) {
    const bucket = fnv1a(`${tokens[i]}_${tokens[i + 1]}`) % EMBEDDING_DIM;
    vec[bucket] = (vec[bucket] ?? 0) + 0.5;
  }

  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm);
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

export function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += (a[i] ?? 0) * (b[i] ?? 0);
  return dot; // inputs are L2-normalized
}