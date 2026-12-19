/**
 * Zero-bandwidth procedural SFX (Web Audio API) — blueprint §6D.
 * MUTED by default; opt-in via the header toggle, persisted in localStorage.
 * Auto-silenced on prefers-reduced-motion and when the tab is hidden.
 */
const STORAGE_KEY = 'job1838.sound';

let ctx: AudioContext | null = null;
let enabled = false;
const listeners = new Set<() => void>();

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(STORAGE_KEY) === '1';
}

/** External-store subscription for useSyncExternalStore (local + cross-tab). */
export function subscribeSound(cb: () => void): () => void {
  listeners.add(cb);
  window.addEventListener('storage', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', cb);
  };
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
  if (!on && ctx) void ctx.suspend();
  listeners.forEach((l) => l());
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!enabled && !isSoundEnabled()) return null;
  enabled = true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  if (document.hidden) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, duration: number, peak: number, type: OscillatorType) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ac.currentTime + start;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(peak, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Soft crystalline tap — primary buttons / nodes. */
export function playTap(): void {
  tone(2000, 0, 0.04, 0.035, 'sine');
}

/** Gentle ascending harmonic chime — quiz pass, milestone, certificate verified. */
export function playChime(): void {
  tone(523.25, 0, 0.3, 0.03, 'sine');
  tone(659.25, 0.09, 0.3, 0.03, 'sine');
  tone(783.99, 0.18, 0.34, 0.03, 'sine');
}

/** Subtle low air-whoosh — wizard stage completion / drawer open. */
export function playWhoosh(): void {
  const ac = audio();
  if (!ac) return;
  const duration = 0.2;
  const buffer = ac.createBuffer(1, ac.sampleRate * duration, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 600;
  const gain = ac.createGain();
  gain.gain.value = 0.025;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}