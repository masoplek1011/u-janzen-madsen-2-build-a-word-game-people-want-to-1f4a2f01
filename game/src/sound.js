// Synthesised sounds for Anagram Forge: short WebAudio bleeps, no audio files.
// The context is created on the first player gesture, so browsers allow it.
let context = null;

function audio() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

/** One short tone: a sine blip that slides from `from` Hz to `to` Hz. */
function tone(from, to, seconds, when = 0, gain = 0.08) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const volume = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    volume.gain.setValueAtTime(gain, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(volume).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  } catch {
    // Sound is decoration: a failure here must never stop the game.
  }
}

/** The sound board: one small function per game moment. */
export const sounds = {
  unlock() { audio(); },
  key() { tone(520, 640, 0.05, 0, 0.04); },
  good() { tone(523, 523, 0.09); tone(659, 659, 0.09, 0.08); tone(784, 784, 0.14, 0.16); },
  bad() { tone(220, 140, 0.18, 0, 0.06); },
  forge() {
    [523, 659, 784, 1047, 1319].forEach((note, i) => tone(note, note, 0.16, i * 0.07, 0.09));
  },
  roundEnd() { tone(784, 784, 0.12); tone(587, 587, 0.12, 0.12); tone(523, 523, 0.2, 0.24); },
  tick() { tone(880, 880, 0.04, 0, 0.03); },
};
