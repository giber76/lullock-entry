// The puzzle: three concentric rings around a moon. Each ring carries part of the
// night — stars, the moon, pines — and a bright guide mark. The player turns a ring
// slowly until its mark meets the faint guide tick at the top; the ring then eases
// home, settles with a glow, and stays put. No score, no timer, no fail state:
// a settled ring is simply one part of the night put to rest.
import { DIAL, KEY_TURN_DEG_PER_SEC, MAX_TURN_DEG_PER_SEC, DRAG_EASE, RINGS, SNAP_DEGREES, SNAP_EASE } from './config.js';
import { clamp, deltaDegrees, wrapDegrees } from './random.js';

export const EVENT_SETTLE = 1;

export function createPuzzle(random) {
  // The stars and fireflies scattered on the rings, fixed by the seed.
  const starSpots = [];
  for (let i = 0; i < 20; i += 1) {
    starSpots.push({ angle: random() * 360, size: 3 + random() * 4.5, twinkle: random() * Math.PI * 2 });
  }
  const fireflies = [];
  for (let i = 0; i < 9; i += 1) {
    fireflies.push({ angle: random() * 360, drift: random() * Math.PI * 2, speed: 0.2 + random() * 0.3 });
  }

  const state = {
    rings: RINGS.map((ring) => ({
      inner: ring.inner,
      outer: ring.outer,
      label: ring.label,
      start: ring.start,
      angle: ring.start,
      target: 0,
      settled: false,
      // The angle the ring is easing toward while dragged or snapping.
      easeAngle: ring.start,
      // The pointer angle a drag is aiming at, or null when not dragged.
      dragTarget: null,
      glow: 0,
    })),
    selected: 0,
    settledCount: 0,
    time: 0,
  };

  /** Which ring, if any, holds the point (x, y) in field coordinates. */
  function ringAt(x, y) {
    const dx = x - DIAL.x;
    const dy = y - DIAL.y;
    const r = Math.hypot(dx, dy);
    for (let i = 0; i < state.rings.length; i += 1) {
      const ring = state.rings[i];
      if (r >= ring.inner - 6 && r <= ring.outer + 6) return i;
    }
    return -1;
  }

  return {
    state,
    starSpots,
    fireflies,
    ringAt,
    /** The ring nearest the centre of the dial (for keyboard selection). */
    select(index) {
      state.selected = clamp(index, 0, state.rings.length - 1);
    },
    /** Nudge the selected ring with the keyboard, at the gentle keyboard pace. */
    nudge(direction, dt) {
      const ring = state.rings[state.selected];
      if (ring.settled) return;
      ring.easeAngle = wrapDegrees(ring.easeAngle + direction * KEY_TURN_DEG_PER_SEC * dt);
    },
    /** Aim a dragged ring at an absolute pointer angle; update() turns it there slowly. */
    drag(index, pointerAngle) {
      const ring = state.rings[index];
      if (ring.settled) return;
      ring.dragTarget = pointerAngle;
    },
    /** Stop dragging a ring: it stays where it is. */
    release(index) {
      const ring = state.rings[index];
      ring.dragTarget = null;
      ring.easeAngle = ring.angle;
    },
    /** Put a ring at an angle outright (screenshot staging only). */
    setAngle(index, angle, settled) {
      const ring = state.rings[index];
      ring.angle = wrapDegrees(angle);
      ring.easeAngle = ring.angle;
      ring.settled = settled;
      ring.glow = settled ? 1 : 0;
      state.settledCount = state.rings.filter((r) => r.settled).length;
    },
    /** Advance the puzzle one fixed step. Returns EVENT_SETTLE when a ring just settled. */
    update(dt) {
      state.time += dt;
      let events = 0;
      for (const ring of state.rings) {
        if (ring.settled) {
          ring.glow = Math.max(0, ring.glow - dt * 0.25);
          continue;
        }
        // A dragged ring turns toward the pointer, never faster than the gentle cap.
        if (ring.dragTarget !== null && ring.dragTarget !== undefined) {
          const delta = deltaDegrees(ring.easeAngle, ring.dragTarget);
          const maxStep = MAX_TURN_DEG_PER_SEC * dt;
          ring.easeAngle = wrapDegrees(ring.easeAngle + clamp(delta, -maxStep, maxStep));
        }
        // Ease the ring toward where the drag (or the snap) is taking it.
        const rate = 1 - Math.exp(-DRAG_EASE * dt);
        ring.angle = wrapDegrees(ring.angle + deltaDegrees(ring.angle, ring.easeAngle) * rate);
        const away = Math.abs(deltaDegrees(ring.angle, ring.target));
        if (away <= SNAP_DEGREES) {
          // Within snap range: ease home instead of following the drag.
          const snapRate = 1 - Math.exp(-SNAP_EASE * dt);
          ring.angle = wrapDegrees(ring.angle + deltaDegrees(ring.angle, ring.target) * snapRate);
          ring.easeAngle = ring.angle;
          if (Math.abs(deltaDegrees(ring.angle, ring.target)) < 0.15) {
            ring.angle = ring.target;
            ring.easeAngle = ring.target;
            ring.settled = true;
            ring.glow = 1;
            state.settledCount += 1;
            events |= EVENT_SETTLE;
          }
        }
      }
      return events;
    },
  };
}
