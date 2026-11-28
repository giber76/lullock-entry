// The breathing cue that closes a session: four slow breaths, 4 s in and 6 s out,
// a circle that swells as you breathe in and shrinks as you breathe out. Nothing
// else happens while it runs — the puzzle is done, the night is settled.
import { BREATH } from './config.js';

export function createBreath() {
  const state = {
    running: false,
    breath: 0,
    phase: 'in',
    phaseTime: 0,
    done: false,
  };

  function phaseLength() {
    return state.phase === 'in' ? BREATH.inhale : BREATH.exhale;
  }

  return {
    state,
    get done() {
      return state.done;
    },
    get running() {
      return state.running;
    },
    start() {
      state.running = true;
      state.breath = 1;
      state.phase = 'in';
      state.phaseTime = 0;
      state.done = false;
    },
    /** Advance one fixed step. */
    update(dt) {
      if (!state.running || state.done) return;
      state.phaseTime += dt;
      if (state.phaseTime >= phaseLength()) {
        state.phaseTime = 0;
        if (state.phase === 'in') {
          state.phase = 'out';
        } else if (state.breath >= BREATH.count) {
          state.done = true;
          state.running = false;
        } else {
          state.breath += 1;
          state.phase = 'in';
        }
      }
    },
    /** The circle's swell, 0 (empty) to 1 (full): grows on the in-breath, shrinks on the out. */
    level() {
      if (!state.running && !state.done) return 0;
      const t = state.phaseTime / phaseLength();
      if (state.phase === 'in') return t;
      return 1 - t;
    },
    /** The words the circle breathes with. */
    words() {
      if (state.done) return 'goodnight';
      return state.phase === 'in' ? 'breathe in…' : 'breathe out…';
    },
    /** "Breath 2 of 4", for the small line under the circle. */
    countLine() {
      return `breath ${state.breath} of ${BREATH.count}`;
    },
  };
}
