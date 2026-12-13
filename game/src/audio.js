// Tiny synthesized sound effects (WebAudio, no assets): move, hit, miss, heal,
// ability, victory and defeat. Silent until the first user gesture.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  const c = ac();
  if (!c || muted) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfx(name) {
  switch (name) {
    case 'select': tone(660, 0.06, 'sine', 0.05); break;
    case 'move': tone(330, 0.08, 'triangle', 0.06); tone(440, 0.08, 'triangle', 0.05, 0.06); break;
    case 'hit': tone(180, 0.12, 'square', 0.07); tone(90, 0.16, 'sawtooth', 0.06, 0.02); break;
    case 'miss': tone(220, 0.1, 'sine', 0.05); tone(160, 0.14, 'sine', 0.05, 0.08); break;
    case 'heal': tone(523, 0.12, 'sine', 0.06); tone(784, 0.18, 'sine', 0.05, 0.1); break;
    case 'ability': tone(392, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, 0.08); tone(784, 0.16, 'triangle', 0.06, 0.16); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.12)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sine', 0.07, i * 0.14)); break;
    default: break;
  }
}

export function toggleMute() { muted = !muted; return muted; }
