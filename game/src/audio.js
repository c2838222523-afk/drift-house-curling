// Synthesized sound: stone rumble, granite clack, broom swish, score chime.
// No audio files, no network — WebAudio oscillators and filtered noise only.

let ctx = null;
let muted = false;
let rumble = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export const toggleMute = () => (muted = !muted);
export const isMuted = () => muted;

function noiseBuffer() {
  const len = ctx.sampleRate * 1.2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function startRumble() {
  if (!ctx || muted || rumble) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(); src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 320;
  const gain = ctx.createGain(); gain.gain.value = 0.0;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  rumble = { src, gain, filter };
}
export function setRumble(speedRatio, sweeping) {
  if (!rumble) return;
  const t = ctx.currentTime;
  rumble.gain.gain.setTargetAtTime(muted ? 0 : 0.05 + speedRatio * 0.11, t, 0.08);
  rumble.filter.frequency.setTargetAtTime(240 + speedRatio * 520 + (sweeping ? 700 : 0), t, 0.08);
}
export function stopRumble() {
  if (!rumble) return;
  const r = rumble; rumble = null;
  r.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  setTimeout(() => { try { r.src.stop(); } catch {} }, 400);
}

export function clack(strength = 0.5) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(2100 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.5, 0.12 + strength * 0.4), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.13);
}

export function chime(good) {
  if (!ctx || muted) return;
  const notes = good ? [659, 880, 1318] : [392, 330, 262];
  notes.forEach((f, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = f;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.55);
  });
}

export function release() {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(180, t);
  osc.frequency.exponentialRampToValueAtTime(90, t + 0.18);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.14, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.22);
}
