// Generated WebAudio: sea-wind noise bed + tiny synthesized effects. No files.
let ctx = null, master = null, muted = false;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    // looping filtered noise = waves against the rocks
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.03;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(filt); filt.connect(g); g.connect(master); src.start(); lfo.start();
  } catch (e) { ctx = null; }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }
function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol || 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  draw:   () => tone(620, 0.08, 'triangle', 0.05, 900),
  play:   () => { tone(440, 0.12, 'triangle', 0.1, 660); tone(880, 0.1, 'sine', 0.06, 0, 0.05); },
  hit:    () => tone(180, 0.16, 'sawtooth', 0.12, 70),
  burn:   () => tone(900, 0.25, 'sawtooth', 0.05, 240),
  block:  () => tone(300, 0.14, 'square', 0.06, 210),
  hurt:   () => tone(140, 0.25, 'sawtooth', 0.14, 60),
  coin:   () => { tone(1320, 0.09, 'sine', 0.08); tone(1760, 0.14, 'sine', 0.08, 0, 0.07); },
  win:    () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, 0, i * 0.13)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.12, 0, i * 0.18)),
  bell:   () => { tone(587, 1.1, 'sine', 0.14); tone(880, 0.8, 'sine', 0.05); },
  click:  () => tone(760, 0.05, 'triangle', 0.05),
  splash: () => tone(500, 0.3, 'sine', 0.1, 120),
  upgrade: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, 0, i * 0.09)),
  thunder: () => { tone(70, 0.9, 'sawtooth', 0.1, 38); tone(52, 1.2, 'sine', 0.12, 30, 0.08); },
};
