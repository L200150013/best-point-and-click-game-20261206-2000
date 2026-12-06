// Nada Pasang — semua bunyi disintesis dengan WebAudio, tanpa berkas suara.
let audioContext = null;
let muted = false;

/** Buat (atau pakai ulang) konteks audio setelah gestur pertama pemain. */
export function ensureAudio() {
  if (audioContext === null) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  }
  if (audioContext && audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

/** Satu nada sinus dengan selubung naik-turun yang lembut. */
function tone(freq, startAt, length, peak) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + startAt);
  osc.stop(ctx.currentTime + startAt + length + 0.05);
}

/** Bunyi-bunyi bernama yang dipakai seluruh game. */
export const sfx = {
  click() { tone(660, 0, 0.09, 0.12); },
  pickup() { tone(523, 0, 0.12, 0.14); tone(784, 0.08, 0.16, 0.14); },
  wrong() { tone(196, 0, 0.22, 0.12); tone(147, 0.1, 0.28, 0.1); },
  unlock() { tone(392, 0, 0.12, 0.14); tone(523, 0.1, 0.12, 0.14); tone(659, 0.2, 0.2, 0.14); },
  bellShort() { tone(880, 0, 0.35, 0.16); tone(1318, 0, 0.2, 0.06); },
  bellLong() { tone(880, 0, 0.9, 0.16); tone(587, 0.05, 0.85, 0.08); },
  clunk() { tone(110, 0, 0.18, 0.18); tone(82, 0.06, 0.22, 0.14); },
  win() {
    [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.14, 0.3, 0.15));
  },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
