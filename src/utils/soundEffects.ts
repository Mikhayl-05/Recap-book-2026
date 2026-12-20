const MUTE_KEY = 'recap-notebook-sfx-muted';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

export function getInitialMuteState(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoredMuteState(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore storage limits
  }
}

function ensureAudio(): { ctx: AudioContext; buffer: AudioBuffer } | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  if (!noiseBuffer) {
    // Generate 1 second of warm pink-ish paper friction noise once in RAM for 0ms latency
    const sampleRate = audioCtx.sampleRate;
    const len = Math.floor(sampleRate * 0.65);
    const buffer = audioCtx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.34) * 1.15;
    }
    noiseBuffer = buffer;
  }
  return { ctx: audioCtx, buffer: noiseBuffer };
}

/** Pre-warm Web Audio context on first user gesture so flips fire with zero delay */
export function unlockAudioEngine(): void {
  ensureAudio();
}

/**
 * Plays a realistic synthesized paper page-turn sound (zero external file fetch = 0ms delay).
 */
export function playPageFlipSound(direction: 'next' | 'prev', muted: boolean): void {
  if (muted) return;
  const ready = ensureAudio();
  if (!ready) return;
  const { ctx, buffer } = ready;
  const now = ctx.currentTime;

  // 1. Main crisp paper friction sweep
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(direction === 'next' ? 1.55 : 1.35, now);
  if (direction === 'next') {
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(2850, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(1120, now + 0.36);
  } else {
    filter.frequency.setValueAtTime(1250, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(860, now + 0.34);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.24, now + 0.045);
  gain.gain.exponentialRampToValueAtTime(0.16, now + 0.18);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.44);

  // 2. Subtle high-frequency page edge rustle
  const rustle = ctx.createBufferSource();
  rustle.buffer = buffer;
  const hpf = ctx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.setValueAtTime(3100, now);

  const rGain = ctx.createGain();
  rGain.gain.setValueAtTime(0.0001, now);
  rGain.gain.linearRampToValueAtTime(0.06, now + 0.03);
  rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

  rustle.connect(hpf);
  hpf.connect(rGain);
  rGain.connect(ctx.destination);
  rustle.start(now + 0.01);
  rustle.stop(now + 0.26);

  // 3. Soft settling thump as the paper rests on the facing stack
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(direction === 'next' ? 115 : 98, now + 0.26);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.39);

  const tGain = ctx.createGain();
  tGain.gain.setValueAtTime(0.0001, now + 0.24);
  tGain.gain.linearRampToValueAtTime(0.055, now + 0.27);
  tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.41);

  osc.connect(tGain);
  tGain.connect(ctx.destination);
  osc.start(now + 0.24);
  osc.stop(now + 0.42);
}
