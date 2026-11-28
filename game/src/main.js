// Lullock — boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, breathing cue and goodnight. When the third ring
// settles, the dusk eases to its dim end and the breathing cue begins on its own.
// ?seed=N fixes the sky. ?shot=start|play|dim|breath (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BREATH, STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, EVENT_SETTLE } from './puzzle.js';
import { createDusk } from './dusk.js';
import { createBreath } from './breath.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const dusk = createDusk();
const breath = createBreath();
const audio = createAudio();
const renderer = createRenderer(canvas, random);

// The world, one object, so the renderer and the screenshots share it.
const world = {
  puzzle,
  dusk,
  breath,
  audio,
  time: 0,
};

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, puzzle);
  let screen = SCREEN_TITLE;
  let breathPause = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    audio.start();
    world.puzzle.state.rings.forEach((ring) => {
      ring.angle = ring.start;
      ring.easeAngle = ring.angle;
      ring.dragTarget = null;
      ring.settled = false;
      ring.glow = 0;
    });
    world.puzzle.state.settledCount = 0;
    world.dusk.setSettled(0);
    world.dusk.setValue(0);
    screen = SCREEN_PLAY;
    announce('Playing. Turn a ring until its gold mark meets the gold tick at the top.');
  }

  function step() {
    const events = puzzle.update(STEP);
    if (events & EVENT_SETTLE) {
      audio.chime();
      dusk.setSettled(puzzle.state.settledCount);
      announce(`A ring settled. ${puzzle.state.settledCount} of 3 rings settled. The night grows darker and quieter.`);
      if (puzzle.state.settledCount === 3) {
        breathPause = BREATH.settlePause;
      }
    }
    dusk.update(STEP);
    audio.setDusk(dusk.value);
    if (screen === SCREEN_PLAY && breathPause > 0) {
      breathPause -= STEP;
      if (breathPause <= 0) {
        breath.start();
        screen = SCREEN_BREATH;
        announce('The night is settled. Breathe in… breathe out… four slow breaths.');
      }
    }
    if (screen === SCREEN_BREATH) {
      breath.update(STEP);
      audio.setBreath(breath.level());
      if (breath.done) {
        screen = SCREEN_GOODNIGHT;
        audio.setBreath(0);
        announce('Goodnight. The night is settled and the room is quiet.');
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen === SCREEN_GOODNIGHT) startSession();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startSession();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_GOODNIGHT) startSession();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    world.time += accumulator;
    // Keyboard nudges turn the selected ring at the gentle pace.
    const dir = input.direction();
    if (dir !== 0 && screen === SCREEN_PLAY) puzzle.nudge(dir, Math.min(accumulator, MAX_FRAME));
    while (accumulator >= STEP) {
      if (screen !== SCREEN_TITLE) step();
      else {
        // On the title the sky still breathes: stars twinkle, clouds drift.
        world.time += 0;
      }
      accumulator -= STEP;
    }
    renderer.draw(world, screen);
  }

  // Leaving the tab never punishes the player: there is nothing to lose here.
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
