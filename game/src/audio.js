// SoundBank: every sound is synthesized with WebAudio, no audio files.
// One clear job: whistle, kick thump and crowd cheer, with a mute toggle.

export function createSoundBank() {
  let context = null;
  let muted = false;
  let cheerNodes = null;

  function ensureContext() {
    if (context) return context;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
    return context;
  }

  function unlockOnGesture() {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }
  window.addEventListener('keydown', unlockOnGesture, { once: true });
  window.addEventListener('mousedown', unlockOnGesture, { once: true });

  function tone(frequency, duration, type, gainValue, slideTo) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  function noiseBurst(duration, gainValue, lowpassHz) {
    const ctx = ensureContext();
    if (!ctx || muted) return null;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpassHz;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    return { source, gain };
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; if (muted) this.stopCheer(); return muted; },
    kick(power) {
      // A short low thump; harder kicks sound heavier.
      tone(150 + power * 60, 0.12, 'sine', 0.35, 55);
      noiseBurst(0.06, 0.12, 900);
    },
    whistle(blasts) {
      // Pea-whistle: two quick blasts for a goal, one long blast for full time.
      const ctx = ensureContext();
      if (!ctx || muted) return;
      for (let i = 0; i < blasts; i++) {
        const start = ctx.currentTime + i * 0.28;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        oscillator.type = 'square';
        oscillator.frequency.value = 2350;
        lfo.type = 'sine';
        lfo.frequency.value = 32;
        lfoGain.gain.value = 180;
        lfo.connect(lfoGain).connect(oscillator.frequency);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
        gain.gain.setValueAtTime(0.12, start + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.26);
        lfo.start(start);
        lfo.stop(start + 0.26);
      }
    },
    startCheer() {
      if (muted || cheerNodes) return;
      cheerNodes = noiseBurst(2.6, 0.5, 1400);
    },
    stopCheer() {
      if (!cheerNodes) return;
      try { cheerNodes.source.stop(); } catch (e) { /* already stopped */ }
      cheerNodes = null;
    },
  };
}
