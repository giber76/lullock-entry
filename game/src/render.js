// The renderer: everything the player sees, painted on one canvas. The palette comes
// from the dusk, so the whole scene — sky, rings, moon, text — darkens together as
// the session deepens, and nothing ever changes in a jump.
import { BREATH, DIAL, FIELD, FONT } from './config.js';
import { clamp, lerp } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_GOODNIGHT = 'goodnight';

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

function rad(deg) {
  return deg * RAD;
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');

  // The fixed starfield, placed once by the seed; each star twinkles slowly.
  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.85,
      r: 0.6 + random() * 1.6,
      phase: random() * TAU,
      speed: 0.3 + random() * 0.7,
    });
  }
  // The drifting clouds, slow and soft.
  const clouds = [];
  for (let i = 0; i < 6; i += 1) {
    clouds.push({ x: random() * FIELD.width, y: 60 + random() * 180, r: 34 + random() * 40, speed: 2 + random() * 3 });
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function drawSky(palette, dusk, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(0.62, palette.skyBottom);
    grad.addColorStop(1, palette.horizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars come out as the night deepens.
    for (const star of stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = (0.2 + dusk * 0.7) * twinkle;
      ctx.fillStyle = palette.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Slow clouds, barely there.
    ctx.fillStyle = palette.horizon;
    for (const cloud of clouds) {
      const cx = ((cloud.x + time * cloud.speed) % (FIELD.width + 160)) - 80;
      ctx.globalAlpha = 0.035 + dusk * 0.035;
      ctx.beginPath();
      ctx.ellipse(cx, cloud.y, cloud.r, cloud.r * 0.32, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function sparkle(x, y, size, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y + size);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function crescent(cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 1.15, cy - r * 0.25, cx + r * 0.35, cy + r * 0.95);
    ctx.quadraticCurveTo(cx + r * 0.75, cy + r * 0.1, cx, cy - r);
    ctx.closePath();
    ctx.fill();
  }

  function pine(x, y, size, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < 3; i += 1) {
      const w = size * (0.9 - i * 0.22);
      const top = y - size * (0.9 - i * 0.3);
      ctx.beginPath();
      ctx.moveTo(x, top - size * 0.35);
      ctx.lineTo(x - w / 2, top + size * 0.3);
      ctx.lineTo(x + w / 2, top + size * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(x - size * 0.06, y, size * 0.12, size * 0.22);
  }

  function drawRingBand(palette, ring, selected, time) {
    // The band itself.
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, ring.outer, 0, TAU);
    ctx.arc(DIAL.x, DIAL.y, ring.inner, 0, TAU, true);
    ctx.fillStyle = palette.ringBand;
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Its edges.
    ctx.strokeStyle = palette.ringEdge;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, ring.outer, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, ring.inner, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // The selected ring gets a soft outline, so keyboard players can see it.
    if (selected) {
      ctx.strokeStyle = palette.guide;
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 1.2);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(DIAL.x, DIAL.y, (ring.inner + ring.outer) / 2, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawGuideTick(palette, ring) {
    // The faint tick at the top of the band: the mark a ring must meet.
    const mid = (ring.inner + ring.outer) / 2;
    ctx.strokeStyle = palette.guide;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(DIAL.x, DIAL.y - ring.outer - 2);
    ctx.lineTo(DIAL.x, DIAL.y - ring.inner + 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // A small gold diamond at the tick, so it reads at a glance.
    ctx.fillStyle = palette.guide;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(DIAL.x, DIAL.y - mid - 9);
    ctx.lineTo(DIAL.x + 6, DIAL.y - mid);
    ctx.lineTo(DIAL.x, DIAL.y - mid + 9);
    ctx.lineTo(DIAL.x - 6, DIAL.y - mid);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function pointOnRing(radius, angleDeg) {
    const a = rad(angleDeg - 90);
    return { x: DIAL.x + Math.cos(a) * radius, y: DIAL.y + Math.sin(a) * radius };
  }

  function drawRingContent(world, ring, index, palette, dusk, time) {
    const mid = (ring.inner + ring.outer) / 2;
    ctx.save();
    ctx.translate(DIAL.x, DIAL.y);
    ctx.rotate(rad(ring.angle));
    ctx.translate(-DIAL.x, -DIAL.y);
    if (index === 0) {
      // Stars: the scattered sparkles, plus the big guide star at the ring's mark.
      for (const spot of world.puzzle.starSpots) {
        const p = pointOnRing(mid, spot.angle);
        const twinkle = 0.6 + 0.4 * Math.sin(time * 0.8 + spot.twinkle);
        sparkle(p.x, p.y, spot.size + 3, palette.star, (0.45 + dusk * 0.4) * twinkle);
      }
      const mark = pointOnRing(mid, 0);
      sparkle(mark.x, mark.y, 15, palette.guide, 0.95);
      ctx.fillStyle = palette.guide;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(mark.x, mark.y, 4, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (index === 1) {
      // The moon: one crescent at the ring's mark, two soft clouds elsewhere.
      const mark = pointOnRing(mid, 0);
      crescent(mark.x, mark.y, 32, palette.moon);
      for (const offset of [125, 235]) {
        const p = pointOnRing(mid, offset);
        ctx.fillStyle = palette.horizon;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 26, 9, 0, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Pines along the bottom of the ring, fireflies drifting between them.
      for (let i = 0; i < 7; i += 1) {
        const angle = 100 + i * 26.6;
        const p = pointOnRing(mid, angle);
        pine(p.x, p.y + 8, 23, palette.pine);
      }
      for (const fly of world.puzzle.fireflies) {
        const p = pointOnRing(mid + 8, fly.angle + Math.sin(time * fly.speed + fly.drift) * 6);
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + fly.drift));
        ctx.fillStyle = palette.firefly;
        ctx.globalAlpha = glow * (0.35 + dusk * 0.6);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const mark = pointOnRing(mid, 0);
      sparkle(mark.x, mark.y, 13, palette.guide, 0.95);
    }
    ctx.restore();

    // A settled ring holds a soft gold glow on its band.
    if (ring.settled && ring.glow > 0.02) {
      ctx.strokeStyle = palette.guide;
      ctx.globalAlpha = ring.glow * 0.55;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(DIAL.x, DIAL.y, mid, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawCentreMoon(world, palette, dusk, time) {
    const settled = world.puzzle.state.settledCount === 3;
    const halo = ctx.createRadialGradient(DIAL.x, DIAL.y, 10, DIAL.x, DIAL.y, DIAL.centre + 46);
    halo.addColorStop(0, palette.moon);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.16 + dusk * 0.2;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.centre + 46, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.moon;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, DIAL.centre, 0, TAU);
    ctx.fill();
    // Closed eyes and a small smile: the moon is asleep, and so nearly are you.
    ctx.strokeStyle = palette.moonFace;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dx of [-30, 30]) {
      ctx.beginPath();
      ctx.arc(DIAL.x + dx, DIAL.y - 8, 13, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y + 22, 12, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    // When the night is settled, a "zzz" drifts up from the moon, slow and looping.
    if (settled) {
      ctx.fillStyle = palette.text;
      for (let i = 0; i < 3; i += 1) {
        const cycle = ((time * 0.12 + i / 3) % 1);
        const zx = DIAL.x + 52 + i * 14;
        const zy = DIAL.y - 40 - cycle * 90;
        ctx.globalAlpha = (1 - cycle) * 0.8;
        ctx.font = `${18 + i * 4}px ${FONT}`;
        ctx.fillText('z', zx, zy);
      }
      ctx.globalAlpha = 1;
    }
  }

  function text(str, x, y, size, color, align = 'center', weight = 400) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawDuskMeter(world, palette) {
    const x = 990;
    const y = 46;
    const settled = world.puzzle.state.settledCount;
    // A small moon that fills with dark as the night deepens.
    ctx.fillStyle = palette.moon;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = palette.panel;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Darken from the bottom in proportion to the dusk.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, TAU);
    ctx.clip();
    ctx.fillStyle = palette.panel;
    ctx.globalAlpha = 0.9;
    const darkHeight = 30 * world.dusk.value;
    ctx.fillRect(x - 15, y + 15 - darkHeight, 30, darkHeight);
    ctx.restore();
    text('night deepens', x + 24, y - 2, 17, palette.muted, 'left');
    text(`${settled} of 3 rings settled`, x + 24, y + 18, 15, palette.muted, 'left');
  }

  function drawFooter(world, palette, line) {
    text(line, FIELD.width / 2, FIELD.height - 34, 20, palette.muted);
    text(world.audio.muted ? 'M — sound off' : 'M — sound on', 990, FIELD.height - 34, 15, palette.muted, 'left');
  }

  function drawTitle(world, palette, dusk) {
    text('Lullock', FIELD.width / 2, 66, 52, palette.text, 'center', 300);
    text('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 108, 22, palette.muted);
    text('Turn the rings until the night settles. No score, no timer — just wind down.', FIELD.width / 2, FIELD.height - 66, 20, palette.text);
    text('Click or press Space to begin  ·  drag a ring, or pick one with 1 2 3 and nudge with ← →', FIELD.width / 2, FIELD.height - 34, 17, palette.muted);
    void dusk;
  }

  function drawPlay(world, palette, time) {
    const settled = world.puzzle.state.settledCount;
    const lines = [
      'Drag a ring slowly around the moon — its gold star meets the gold tick at the top.',
      'One ring settled. The night is already a little darker, a little quieter.',
      'Two rings settled. One more, and the night is ready for sleep.',
      'The night is settled. Breathe with the circle…',
    ];
    text(lines[settled], FIELD.width / 2, 88, 21, palette.text);
    if (settled === 0) {
      text('the gold star, the crescent moon and the pines each want the top of the dial', FIELD.width / 2, 118, 17, palette.muted);
    }
    drawFooter(world, palette, settled === 3 ? 'stay a moment — the breathing cue is coming' : 'nothing here can be failed · nothing is timed');
    void time;
  }

  function drawBreath(world, palette, time) {
    const breath = world.breath;
    const level = breath.level();
    // The breathing ring swells and shrinks around the sleeping moon, which stays
    // visible in its middle: a ring, never a disc that would swallow the moon.
    const radius = 108 + level * 72;
    const cx = FIELD.width / 2;
    const cy = 382;
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.8);
    ctx.strokeStyle = palette.breathCircle;
    ctx.globalAlpha = 0.18 + 0.08 * pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 196, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // A faint wash inside the ring, so the swell reads even at a glance.
    const wash = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
    wash.addColorStop(0, palette.breathCircle);
    wash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = palette.breathCircle;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    text(breath.words(), cx, 108, 44, palette.text, 'center', 300);
    text(breath.countLine(), cx, 152, 19, palette.muted);
    text('in through the nose… out slow through the mouth', cx, FIELD.height - 66, 19, palette.text);
    text('four slow breaths, then goodnight', cx, FIELD.height - 34, 17, palette.muted);
  }

  function drawGoodnight(world, palette) {
    text('Goodnight.', FIELD.width / 2, 250, 54, palette.text, 'center', 300);
    text('The night is settled and the room is quiet.', FIELD.width / 2, 320, 22, palette.muted);
    text('Sleep well — Lullock will be here tomorrow night.', FIELD.width / 2, 352, 22, palette.muted);
    text('Press R or tap to begin again', FIELD.width / 2, FIELD.height - 34, 18, palette.text);
    void world;
  }

  function draw(world, screen) {
    resize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height) / dpr;
    const ox = (canvas.width / dpr - FIELD.width * scale) / 2;
    const oy = (canvas.height / dpr - FIELD.height * scale) / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The sky fills the whole window first, so a window wider than the field shows
    // sky at its edges instead of flat letterbox bands; the field's own sky, drawn
    // next, blends into it.
    const fullSky = ctx.createLinearGradient(0, 0, 0, canvas.height / dpr);
    fullSky.addColorStop(0, world.dusk.palette().skyTop);
    fullSky.addColorStop(0.62, world.dusk.palette().skyBottom);
    fullSky.addColorStop(1, world.dusk.palette().horizon);
    ctx.fillStyle = fullSky;
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);

    const palette = world.dusk.palette();
    const dusk = world.dusk.value;
    const time = world.time;

    drawSky(palette, dusk, time);

    if (screen === SCREEN_BREATH) {
      drawCentreMoon(world, palette, dusk, time);
      drawBreath(world, palette, time);
      drawDuskMeter(world, palette);
      return;
    }
    if (screen === SCREEN_GOODNIGHT) {
      drawCentreMoon(world, palette, dusk, time);
      drawGoodnight(world, palette);
      drawDuskMeter(world, palette);
      return;
    }

    // The dial: bands, contents, guide ticks, then the moon at its heart.
    for (let i = 0; i < world.puzzle.state.rings.length; i += 1) {
      const ring = world.puzzle.state.rings[i];
      drawRingBand(palette, ring, world.puzzle.state.selected === i && screen === SCREEN_PLAY, time);
    }
    for (let i = 0; i < world.puzzle.state.rings.length; i += 1) {
      drawRingContent(world, world.puzzle.state.rings[i], i, palette, dusk, time);
    }
    for (const ring of world.puzzle.state.rings) drawGuideTick(palette, ring);
    drawCentreMoon(world, palette, dusk, time);
    drawDuskMeter(world, palette);

    if (screen === SCREEN_TITLE) drawTitle(world, palette, dusk);
    else drawPlay(world, palette, time);
  }

  return { draw, resize };
}
