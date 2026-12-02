// Tiny synthesised sounds with WebAudio: no audio files, nothing fetched.
// The context is created on the first user gesture, so browsers that block
// sound before interaction stay silent instead of throwing.

export function createSound() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(frequency, duration, type, gainValue) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return {
    /** Call from a user gesture so the browser unlocks audio. */
    unlock() { ensure(); },
    plant() { blip(220, 0.12, 'triangle', 0.12); },
    water() { blip(520, 0.18, 'sine', 0.08); blip(660, 0.22, 'sine', 0.06); },
    harvest() { blip(660, 0.1, 'triangle', 0.12); setTimeout(() => blip(880, 0.16, 'triangle', 0.12), 90); },
    coin() { blip(990, 0.1, 'square', 0.05); setTimeout(() => blip(1320, 0.14, 'square', 0.05), 80); },
    weed() { blip(180, 0.1, 'sawtooth', 0.06); },
    day() { blip(440, 0.14, 'triangle', 0.1); setTimeout(() => blip(554, 0.2, 'triangle', 0.1), 120); },
  };
}
