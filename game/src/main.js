// Mallowmere Garden — main: boot and the one loop.
// Input is read every frame, the gardener walks in fixed 1/60 s steps,
// the world advances only when the player acts or a day ends, and the
// renderer paints what is there. Screens: title, play, paused, help, win.
//
// ?seed=N fixes the weather dice. ?shot=cover|plant|summer|harvest (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, CROP_ORDER, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_COIN, EVENT_DIG, EVENT_ERROR, EVENT_GOAL, EVENT_HARVEST, EVENT_NEW_DAY,
  EVENT_PLANT, EVENT_WATER, createWorld, plotCentre,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_END_DAY, ACTION_HELP, ACTION_MUTE,
  ACTION_PAUSE, ACTION_SELL, createInput,
} from './input.js';
import {
  isMuted, playCoin, playDay, playDig, playError, playHarvest, playPlant,
  playWater, playWin, toggleMute,
} from './audio.js';
import { createRenderer, SCREEN_HELP, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
let winShown = false;
let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
} catch {
  best = 0;
}

function announce(message) {
  status.textContent = message;
}

function playEvent(events) {
  if (events & EVENT_DIG) playDig();
  if (events & EVENT_PLANT) playPlant();
  if (events & EVENT_WATER) playWater();
  if (events & EVENT_HARVEST) playHarvest();
  if (events & EVENT_COIN) playCoin();
  if (events & EVENT_NEW_DAY) playDay();
  if (events & EVENT_ERROR) playError();
  if (events & EVENT_GOAL) {
    playWin();
    try {
      if (world.state.earned > best) window.localStorage.setItem(BEST_KEY, String(world.state.earned));
    } catch {
      // Storage can be off: the best then lasts this visit only.
    }
  }
}

function nearestPlotIndex() {
  const g = world.state.gardener;
  let bestIndex = 0;
  let bestDist = Infinity;
  for (let i = 0; i < 16; i += 1) {
    const c = plotCentre(i);
    const d = (c.x - g.x) ** 2 + (c.y - g.y) ** 2;
    if (d < bestDist) {
      bestDist = d;
      bestIndex = i;
    }
  }
  return bestIndex;
}

function useToolOn(index) {
  const events = world.usePlot(index, world.state.selectedTool);
  playEvent(events);
  announce(world.state.message);
  if ((events & EVENT_GOAL) && !winShown) {
    winShown = true;
    screen = SCREEN_WIN;
  }
}

function endDay() {
  playEvent(world.endDay());
  announce(world.state.message);
}

function cycleSeed() {
  const order = CROP_ORDER;
  const next = order[(order.indexOf(world.state.selectedCrop) + 1) % order.length];
  world.state.selectedCrop = next;
  world.state.message = `Seed chosen: ${next}. Sow it with tool 2.`;
  announce(world.state.message);
}

function handleClick(hit) {
  if (!hit) return;
  const s = world.state;
  if (hit.kind === 'start') {
    if (screen === SCREEN_TITLE) announce('Gardening! Till a bed, sow a seed, water it daily.');
    screen = SCREEN_PLAY;
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  if (hit.kind === 'plot') useToolOn(hit.id);
  else if (hit.kind === 'tool') {
    s.selectedTool = hit.id;
    announce(`Tool: ${hit.id}.`);
  } else if (hit.kind === 'seed') {
    s.selectedCrop = hit.id;
    announce(`Seed chosen: ${hit.id}.`);
  } else if (hit.kind === 'buy') playEvent(world.buySeed(hit.id));
  else if (hit.kind === 'sell') playEvent(world.sellHarvest());
  else if (hit.kind === 'endDay') endDay();
  else if (hit.kind === 'sound') {
    toggleMute();
    announce(isMuted() ? 'Sound off.' : 'Sound on.');
  } else if (hit.kind === 'help') screen = SCREEN_HELP;
}

/** Advance particles, floating text and the gardener's walk one step. */
function tickFx() {
  const s = world.state;
  for (const p of s.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.kind === 'drop' ? 0.12 : 0.02;
    p.life -= 1;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  for (const f of s.floats) {
    f.y -= 0.7;
    f.life -= 1;
  }
  s.floats = s.floats.filter((f) => f.life > 0);
  if (s.toast > 0) s.toast -= 1;

  const g = s.gardener;
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  g.walking = false;
  if (g.tx !== 0 || g.ty !== 0) {
    if (dist > 4) {
      const speed = 4.2;
      g.x += (dx / dist) * speed;
      g.y += (dy / dist) * speed;
      g.facing = dx < -1 ? -1 : dx > 1 ? 1 : g.facing;
      g.walking = true;
    } else {
      g.tx = 0;
      g.ty = 0;
    }
  }
}

function runShot(name) {
  const shotScreen = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, shotScreen, { muted: isMuted(), mouse: input.mouse });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;

  function stepKeyboard() {
    const g = world.state.gardener;
    const dir = input.direction();
    if (dir.x !== 0 || dir.y !== 0) {
      g.tx = 0;
      g.ty = 0;
      g.x = Math.min(566, Math.max(56, g.x + dir.x * 4.2));
      g.y = Math.min(628, Math.max(108, g.y + dir.y * 4.2));
      g.facing = dir.x < 0 ? -1 : dir.x > 0 ? 1 : g.facing;
      g.walking = true;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;

    const { actions, tool } = input.takeActions();
    if (tool && screen === SCREEN_PLAY) world.state.selectedTool = tool;
    for (const click of input.takeClicks()) handleClick(renderer.hitTest(click.x, click.y));

    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_CONFIRM) useToolOn(nearestPlotIndex());
      if (actions & ACTION_END_DAY) endDay();
      if (actions & ACTION_CYCLE_SEED) cycleSeed();
      if (actions & ACTION_SELL) playEvent(world.sellHarvest());
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
      if (actions & ACTION_HELP) screen = SCREEN_HELP;
    } else if (screen === SCREEN_PAUSED || screen === SCREEN_HELP || screen === SCREEN_WIN) {
      if (actions & ACTION_CONFIRM) screen = SCREEN_PLAY;
      else if ((actions & ACTION_PAUSE) && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if ((actions & ACTION_HELP) && screen === SCREEN_HELP) screen = SCREEN_PLAY;
    } else if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) {
        screen = SCREEN_PLAY;
        announce('Gardening! Till a bed, sow a seed, water it daily.');
      }
    }
    if (actions & ACTION_MUTE) toggleMute();

    while (accumulator >= STEP) {
      if (screen === SCREEN_PLAY) stepKeyboard();
      tickFx();
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, { muted: isMuted(), mouse: input.mouse });
  }

  announce('Mallowmere Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
