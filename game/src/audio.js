// Synthesized WebAudio cues — no audio files, nothing loads over the network.
let ctx = null;
export const sound = { on: true };

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.14, delay = 0, slideTo = null) {
  if (!sound.on) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  find(combo = 1) { const base = 620 + Math.min(combo, 6) * 70; tone(base, 0.14, 'triangle', 0.16); tone(base * 1.5, 0.2, 'triangle', 0.13, 0.07); },
  miss() { tone(180, 0.22, 'sawtooth', 0.07, 0, 110); },
  hint() { tone(880, 0.3, 'sine', 0.1, 0, 1320); tone(1760, 0.24, 'sine', 0.05, 0.1); },
  click() { tone(440, 0.06, 'square', 0.05); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.15, i * 0.12)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.16)); },
  unlock() { tone(784, 0.16, 'triangle', 0.12); tone(1174, 0.26, 'triangle', 0.12, 0.1); },
};
