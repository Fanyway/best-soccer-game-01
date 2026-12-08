// Sunset Cup sound: every effect is synthesised with WebAudio, no audio files.
let ctx = null;
let crowdGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.0;
    crowdGain.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol || 0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, lowpass) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = lowpass || 1200;
  const gain = ctx.createGain(); gain.gain.value = vol || 0.2;
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start(t);
}

export function playKick(power) {
  tone(150 + power * 60, 0.09, 'triangle', 0.16 + power * 0.1, 70);
  noiseBurst(0.05, 0.08, 900);
}
export function playPass() { tone(320, 0.07, 'sine', 0.1, 520); }
export function playBounce() { tone(110, 0.05, 'sine', 0.07, 80); }
export function playClick() { tone(660, 0.05, 'square', 0.06); }
export function playWhistle(long) {
  tone(2350, long ? 0.7 : 0.28, 'square', 0.05);
  setTimeout(() => tone(2350, long ? 0.5 : 0.2, 'square', 0.05), long ? 750 : 300);
}
export function playGoalCheer() {
  noiseBurst(1.4, 0.35, 2600);
  tone(523, 0.35, 'triangle', 0.1, 784);
  setTimeout(() => tone(659, 0.4, 'triangle', 0.1, 880), 180);
  if (crowdGain) crowdGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.2);
}
export function setCrowd(level) {
  if (crowdGain && ctx) crowdGain.gain.linearRampToValueAtTime(0.012 + level * 0.03, ctx.currentTime + 0.5);
}
