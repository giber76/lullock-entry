// The screenshot scenes behind ?shot=start|play|dim|breath. Each one stages the
// exact state a real session reaches at that point — the same angles, the same
// settled rings, the same dusk — so every frame is what a short game really looks
// like, and the same seed always gives the same frame.
import { BREATH, RINGS, STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the brighter opening, nothing settled. play: one ring settled, the night
 * a third dimmed. dim: all three settled, the dim end. breath: the breathing cue,
 * mid-way through its second slow breath.
 */
export function stageShot(name, world) {
  const puzzle = world.puzzle;
  if (name === 'play') {
    puzzle.setAngle(0, 0, true);
    puzzle.setAngle(1, 34, false);
    puzzle.setAngle(2, -47, false);
    world.dusk.setSettled(1);
    world.dusk.setValue(1 / 3);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    puzzle.setAngle(0, 0, true);
    puzzle.setAngle(1, 0, true);
    puzzle.setAngle(2, 0, true);
    world.dusk.setSettled(3);
    world.dusk.setValue(1);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    puzzle.setAngle(0, 0, true);
    puzzle.setAngle(1, 0, true);
    puzzle.setAngle(2, 0, true);
    world.dusk.setSettled(3);
    world.dusk.setValue(1);
    world.breath.start();
    // Step the cue forward to the middle of its second in-breath.
    const steps = Math.round((BREATH.inhale + BREATH.exhale + BREATH.inhale * 0.6) / STEP);
    for (let i = 0; i < steps; i += 1) world.breath.update(STEP);
    return { screen: SCREEN_BREATH };
  }
  puzzle.setAngle(0, RINGS[0].start, false);
  puzzle.setAngle(1, RINGS[1].start, false);
  puzzle.setAngle(2, RINGS[2].start, false);
  world.dusk.setSettled(0);
  world.dusk.setValue(0);
  return { screen: SCREEN_TITLE };
}
