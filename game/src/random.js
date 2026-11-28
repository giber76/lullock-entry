// A tiny seeded random number generator (mulberry32), so a screenshot seed always
// stages the same sky. Nothing here depends on Math.random.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An angle in degrees, wrapped to (-180, 180]. */
export function wrapDegrees(angle) {
  let a = angle % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return a;
}

/** The shortest signed distance, in degrees, from `from` to `to`. */
export function deltaDegrees(from, to) {
  return wrapDegrees(to - from);
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
