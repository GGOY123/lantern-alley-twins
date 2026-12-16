// Chimes made with WebAudio oscillators: nothing is loaded, nothing is fetched. Every sound is a
// short envelope over two or three sine tones. If the browser has no audio context (or the player
// muted it) every call is a quiet no-op.

export function createAudio() {
  let context = null;
  let enabled = true;
  let master = null;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    const AudioCtor = typeof window !== 'undefined' ? window.AudioContext ?? window.webkitAudioContext : null;
    if (!AudioCtor) return null;
    try {
      context = new AudioCtor();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      context = null;
      master = null;
    }
    return context;
  }

  /** One enveloped tone. `delay` is in seconds from now, `slideTo` glides the frequency. */
  function tone({ frequency, duration = 0.18, type = 'sine', gain = 0.2, delay = 0, slideTo = null }) {
    const ctx = ensureContext();
    if (!ctx || !master || !enabled) return;
    const startAt = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), startAt + duration);
    envelope.gain.setValueAtTime(0.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(gain, startAt + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  return {
    /** Call from the first click or key press: browsers only allow audio after a gesture. */
    unlock() {
      ensureContext();
    },
    /** A find: a rising two-note chime that climbs with the streak. */
    found(streak = 1) {
      const base = 620 + Math.min(streak, 7) * 45;
      tone({ frequency: base, duration: 0.13, type: 'triangle', gain: 0.16 });
      tone({ frequency: base * 1.5, duration: 0.22, type: 'sine', gain: 0.14, delay: 0.07 });
      if (streak >= 3) tone({ frequency: base * 2, duration: 0.2, type: 'sine', gain: 0.08, delay: 0.13 });
    },
    /** A miss: a short downward thud. */
    miss() {
      tone({ frequency: 220, duration: 0.16, type: 'sawtooth', gain: 0.1, slideTo: 110 });
      tone({ frequency: 150, duration: 0.2, type: 'sine', gain: 0.08, delay: 0.02, slideTo: 80 });
    },
    /** The hint button: a soft two-note ping. */
    hint() {
      tone({ frequency: 880, duration: 0.1, type: 'sine', gain: 0.1 });
      tone({ frequency: 1170, duration: 0.16, type: 'sine', gain: 0.08, delay: 0.09 });
    },
    /** Set cleared: four notes up a major arpeggio. */
    setComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        tone({ frequency, duration: 0.26, type: 'triangle', gain: 0.13, delay: index * 0.11 });
      });
    },
    /** All four sets: the same arpeggio twice, brighter. */
    gameComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((frequency, index) => {
        tone({ frequency, duration: 0.3, type: 'triangle', gain: 0.12, delay: index * 0.1 });
        tone({ frequency: frequency * 2, duration: 0.2, type: 'sine', gain: 0.05, delay: index * 0.1 + 0.04 });
      });
    },
    /** Time ran out: two low notes. */
    timeUp() {
      tone({ frequency: 330, duration: 0.24, type: 'triangle', gain: 0.12 });
      tone({ frequency: 247, duration: 0.34, type: 'triangle', gain: 0.1, delay: 0.18 });
    },
    /** A click on an already-found ring or empty sky, when nothing is at stake. */
    tick() {
      tone({ frequency: 520, duration: 0.05, type: 'square', gain: 0.03 });
    },
    setEnabled(value) {
      enabled = value;
    },
    get enabled() {
      return enabled;
    },
    get contextState() {
      return context ? context.state : 'none';
    },
  };
}
