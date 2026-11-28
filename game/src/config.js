// Lullock — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// The dial: three concentric rings the player turns, and the moon at its heart.
export const DIAL = { x: 640, y: 382, outer: 240, centre: 86 };

// Each ring: its band (inner/outer radius), its guide angle (0 = straight up) and the
// angle it starts at, so every session opens scrambled but never far from a settle.
export const RINGS = [
  { inner: 196, outer: 236, start: -52, label: 'stars' },
  { inner: 146, outer: 190, start: 41, label: 'moon' },
  { inner: 96, outer: 140, start: -118, label: 'pines' },
];

// How close, in degrees, a ring must be to its guide before it eases home and settles.
export const SNAP_DEGREES = 7;
// The gentlest the drag may feel: the ring never turns faster than this, however hard it is dragged.
export const MAX_TURN_DEG_PER_SEC = 55;
// Keyboard nudge speed, degrees per second.
export const KEY_TURN_DEG_PER_SEC = 30;
// How fast a dragged ring eases toward the pointer's angle (per second).
export const DRAG_EASE = 10;
// How fast a ring within snap range eases home (per second).
export const SNAP_EASE = 4;

// Dusk: 0 is the brighter opening, 1 the dim end. Dusk only ever eases toward its
// target (one third per settled ring); it never jumps.
export const DUSK = {
  // Per-second exponential approach rate toward the target dusk.
  ease: 0.35,
  // The dim end stops here in play, so the last frame is dark but never black.
  settledTarget: 1,
};

// The breathing cue: four slow breaths, 4 s in and 6 s out each.
export const BREATH = { inhale: 4, exhale: 6, count: 4, settlePause: 1.4 };

// Sound: all of it is synthesised in the browser; no audio file is shipped.
export const AUDIO = {
  padGain: 0.045,
  padFrequencies: [110, 164.81, 220],
  chimeGain: 0.07,
  chimeFrequencies: [880, 659.25],
  breathGain: 0.05,
  breathFrequency: 329.63,
  airGain: 0.006,
  // As dusk deepens the pad quiets toward this fraction of its opening level.
  quietFloor: 0.3,
};

// The palette, at dusk 0 (brighter opening) and dusk 1 (dim end). Every colour the
// renderer paints is a blend between its two ends, so nothing ever changes in a jump.
export const PALETTE = {
  skyTop: ['#46587e', '#0b1024'],
  skyBottom: ['#8d7d9e', '#1a2140'],
  horizon: ['#a89ab5', '#232c52'],
  star: ['#f5edd8', '#e8ecff'],
  ringBand: ['#5d6b8c', '#2b3355'],
  ringEdge: ['#8fa0c4', '#4a5578'],
  guide: ['#f2d98c', '#e9d18a'],
  moon: ['#f7eec9', '#dfe4f7'],
  moonFace: ['#8a7a5e', '#5d6480'],
  pine: ['#46684f', '#243d2b'],
  firefly: ['#ffe9a3', '#ffe9a3'],
  text: ['#f4efe4', '#dfe6f5'],
  muted: ['#c9c2d4', '#8b93b8'],
  breathCircle: ['#e8d9a8', '#c9d4f2'],
  panel: ['#3c4666', '#1c2342'],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
