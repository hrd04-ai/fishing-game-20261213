// Synthesized WebAudio: every sound is built from oscillators and filtered
// noise, so the game ships no audio files. Sounds wake on the first input.
let ctx = null;
let master = null;
let muted = false;
let lapping = null;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startLapping();
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noiseBurst(dur, { gain = 0.25, from = 900, to = 300, delay = 0, q = 0.8 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}
// A slow filtered-noise wash under everything: water against the hull.
function startLapping() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; data[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
  lapping = src;
}

export const sfx = {
  click: () => tone(660, 0.06, { type: 'triangle', gain: 0.12 }),
  castWhoosh: () => noiseBurst(0.42, { gain: 0.16, from: 500, to: 2400, q: 2.2 }),
  splash: (big = 1) => noiseBurst(0.35 + big * 0.15, { gain: 0.14 + big * 0.1, from: 1400, to: 380 }),
  nibble: () => tone(920, 0.07, { type: 'sine', gain: 0.07, slideTo: 640 }),
  bitePlip: () => { tone(1180, 0.1, { gain: 0.22, slideTo: 520 }); tone(1760, 0.14, { gain: 0.14, delay: 0.05 }); },
  hookSet: () => { noiseBurst(0.16, { gain: 0.2, from: 900, to: 2400 }); tone(240, 0.18, { type: 'triangle', gain: 0.16, slideTo: 130 }); },
  reelClick: () => tone(2100, 0.03, { type: 'square', gain: 0.035 }),
  strainCreak: () => tone(96, 0.3, { type: 'sawtooth', gain: 0.05, slideTo: 72 }),
  lineSnap: () => { noiseBurst(0.12, { gain: 0.3, from: 3200, to: 900, q: 3 }); tone(1500, 0.22, { gain: 0.12, slideTo: 300 }); },
  escape: () => { noiseBurst(0.4, { gain: 0.16, from: 1100, to: 300 }); tone(420, 0.3, { gain: 0.08, slideTo: 210 }); },
  catchChime: (rare = 0) => {
    const base = [523, 659, 784, 1047, 1319];
    base.forEach((f, i) => tone(f * (1 + rare * 0.06), 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.085 }));
  },
  coin: () => { tone(1568, 0.09, { type: 'square', gain: 0.06 }); tone(2093, 0.2, { type: 'square', gain: 0.06, delay: 0.07 }); },
  buy: () => { tone(784, 0.12, { type: 'triangle', gain: 0.14 }); tone(1175, 0.22, { type: 'triangle', gain: 0.14, delay: 0.09 }); },
  denied: () => tone(196, 0.2, { type: 'triangle', gain: 0.12, slideTo: 147 }),
  dayBell: () => { tone(880, 0.7, { type: 'sine', gain: 0.14 }); tone(1320, 0.9, { type: 'sine', gain: 0.08, delay: 0.12 }); },
};
