// Input: pointer drags on the dial and the keyboard. Dragging a ring turns it at
// the puzzle's own gentle pace — the drag only aims, the ring decides how fast.
// Keys: 1/2/3 pick a ring, ←/→ nudge it, Space/Enter confirm, M mutes, R restarts.
import { DIAL, FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas, puzzle) {
  let actions = 0;
  let dragging = -1;
  let lastAngle = 0;
  const keys = { left: false, right: false };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  function pointerAngle(p) {
    const dx = p.x - DIAL.x;
    const dy = p.y - DIAL.y;
    // 0 degrees is straight up, growing clockwise, matching the puzzle's angles.
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = toField(event);
    const ring = puzzle.ringAt(p.x, p.y);
    if (ring >= 0) {
      puzzle.select(ring);
      dragging = ring;
      lastAngle = pointerAngle(p);
      puzzle.drag(ring, lastAngle);
    } else {
      actions |= ACTION_CONFIRM;
    }
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Not all browsers grant capture; the drag still works without it.
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (dragging < 0) return;
    const angle = pointerAngle(toField(event));
    // Feed the drag the pointer's angle; the puzzle caps how fast the ring follows.
    puzzle.drag(dragging, angle);
    lastAngle = angle;
  });

  function endDrag() {
    if (dragging >= 0) {
      puzzle.release(dragging);
      dragging = -1;
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      puzzle.select(Number(event.key) - 1);
    } else if (event.key === 'ArrowLeft') {
      keys.left = true;
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      keys.right = true;
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') {
      actions |= ACTION_MUTE;
    } else if (event.key === 'r' || event.key === 'R') {
      actions |= ACTION_RESTART;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft') keys.left = false;
    if (event.key === 'ArrowRight') keys.right = false;
  });

  return {
    /** The actions queued since the last call, as a bitmask. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** -1, 0 or 1: the held arrow key's nudge direction. */
    direction() {
      return (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    },
    get dragging() {
      return dragging;
    },
  };
}
