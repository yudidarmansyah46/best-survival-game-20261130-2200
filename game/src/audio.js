// All sound is synthesized with WebAudio — no audio files, no network.
// Short oscillator and filtered-noise blips for chop, pickup, craft,
// bites, growls and the campfire's crackle.
export function makeSounds() {
  let context = null;
  let muted = false;
  let crackleTimer = null;

  function ensure() {
    if (!context) {
      try {
        context = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function noise(dur, gain, filterFreq) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start();
  }

  return {
    setMuted(value) {
      muted = value;
    },
    unlock() {
      ensure();
    },
    chop() { tone(180, 0.09, 'triangle', 0.18, 90); noise(0.06, 0.1, 900); },
    pickup() { tone(660, 0.09, 'sine', 0.16, 990); },
    craft() { tone(523, 0.12, 'sine', 0.16); setTimeout(() => tone(784, 0.16, 'sine', 0.16), 90); },
    swing() { noise(0.12, 0.08, 2400); },
    hit() { tone(220, 0.1, 'square', 0.14, 110); noise(0.08, 0.12, 700); },
    hurt() { tone(140, 0.22, 'sawtooth', 0.2, 70); },
    eat() { tone(300, 0.08, 'sine', 0.14, 420); setTimeout(() => tone(360, 0.08, 'sine', 0.12, 480), 110); },
    growl() { tone(70, 0.7, 'sawtooth', 0.12, 48); },
    wolfDown() { tone(392, 0.14, 'sine', 0.16, 196); },
    dayChime() { tone(523, 0.2, 'sine', 0.12); setTimeout(() => tone(659, 0.24, 'sine', 0.12), 140); },
    startCrackle() {
      if (crackleTimer) return;
      crackleTimer = setInterval(() => {
        if (!muted && Math.random() < 0.5) noise(0.05, 0.03, 1600);
      }, 420);
    },
    stopCrackle() {
      if (crackleTimer) { clearInterval(crackleTimer); crackleTimer = null; }
    },
  };
}
