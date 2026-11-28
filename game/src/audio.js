// Sound, all synthesised in the browser with WebAudio: a low warm pad, a soft chime
// when a ring settles, a breath tone that follows the breathing circle, and a faint
// wash of night air. Nothing is loaded from a file. The master gain follows the
// dusk, so the sound quiets gradually as the scene dims — never in a jump — and
// nothing starts until the player's first gesture (the browser's autoplay rule).
import { AUDIO } from './config.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let breathGain = null;
  let airGain = null;
  let started = false;
  let muted = false;
  let dusk = 0;
  let breathLevel = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      padGain = ctx.createGain();
      padGain.gain.value = AUDIO.padGain;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 620;
      padGain.connect(padFilter);
      padFilter.connect(master);
      for (const freq of AUDIO.padFrequencies) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.detune.value = (freq === 220 ? -4 : 3);
        osc.connect(padGain);
        osc.start();
      }

      breathGain = ctx.createGain();
      breathGain.gain.value = 0;
      const breathOsc = ctx.createOscillator();
      breathOsc.type = 'sine';
      breathOsc.frequency.value = AUDIO.breathFrequency;
      breathOsc.connect(breathGain);
      breathGain.connect(master);
      breathOsc.start();

      // Night air: looped noise through a lowpass, barely there.
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'lowpass';
      airFilter.frequency.value = 320;
      airGain = ctx.createGain();
      airGain.gain.value = AUDIO.airGain;
      noise.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(master);
      noise.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  /** Start the sound after a user gesture; safe to call more than once. */
  function start() {
    if (started) return;
    if (!ensure()) return;
    started = true;
    if (ctx.state === 'suspended') void ctx.resume();
    applyGain();
  }

  function applyGain() {
    if (!ctx || !master) return;
    const quiet = 1 - dusk * (1 - AUDIO.quietFloor);
    const target = muted ? 0 : quiet;
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.8);
    if (breathGain) breathGain.gain.setTargetAtTime(muted ? 0 : AUDIO.breathGain * breathLevel, ctx.currentTime, 0.4);
  }

  return {
    /** True once the pad is playing. */
    get started() {
      return started;
    },
    get muted() {
      return muted;
    },
    start,
    /** Tell the sound how dim the scene is, so it can quiet gradually. */
    setDusk(value) {
      dusk = value;
      if (started) applyGain();
    },
    /** The breathing circle's swell, 0 (empty) to 1 (full); the breath tone follows it. */
    setBreath(level) {
      breathLevel = level;
      if (started) applyGain();
    },
    /** A soft two-note chime, for a ring settling. */
    chime() {
      if (!started || !ctx || muted) return;
      const now = ctx.currentTime;
      for (let i = 0; i < AUDIO.chimeFrequencies.length; i += 1) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = AUDIO.chimeFrequencies[i];
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, now + i * 0.12);
        gain.gain.linearRampToValueAtTime(AUDIO.chimeGain, now + i * 0.12 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 1.8);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 2);
      }
    },
    toggleMute() {
      muted = !muted;
      if (started) applyGain();
      return muted;
    },
  };
}
