// Dusk: the slow dimming of the scene and the quieting of the sound, both driven by
// one number. Dusk has a target (one third per settled ring) and a value that only
// ever eases toward it, so the light and the volume never jump.
import { DUSK, PALETTE } from './config.js';
import { clamp, lerp } from './random.js';

/** Parse a #rrggbb colour into [r, g, b]. */
function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** Blend two #rrggbb colours by t (0 = first, 1 = second). */
export function mixHex(a, b, t) {
  const ca = rgb(a);
  const cb = rgb(b);
  const c = ca.map((v, i) => Math.round(lerp(v, cb[i], t)));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export function createDusk() {
  const state = {
    value: 0,
    target: 0,
    // The settled count this dusk is easing toward; kept so the renderer can label it.
    settled: 0,
  };

  return {
    state,
    /** The current dusk, 0 (bright opening) to 1 (dim end). */
    get value() {
      return state.value;
    },
    /** How many rings have settled, 0 to 3. */
    get settled() {
      return state.settled;
    },
    /** Aim the dusk at a new settled count; the value follows slowly. */
    setSettled(count) {
      state.settled = count;
      state.target = (count / 3) * DUSK.settledTarget;
    },
    /** Set the dusk outright (screenshot staging only: the exact state a real session reaches). */
    setValue(value) {
      state.value = clamp(value, 0, 1);
      state.target = state.value;
    },
    /** Ease the value toward its target; call once per fixed step. */
    update(dt) {
      const rate = 1 - Math.exp(-DUSK.ease * dt);
      state.value += (state.target - state.value) * rate;
      if (Math.abs(state.target - state.value) < 0.0005) state.value = state.target;
    },
    /** The palette at the current dusk: every colour blended between its two ends. */
    palette() {
      const t = state.value;
      const out = {};
      for (const key of Object.keys(PALETTE)) out[key] = mixHex(PALETTE[key][0], PALETTE[key][1], t);
      return out;
    },
  };
}
