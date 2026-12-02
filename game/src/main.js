// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and season over.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, CROP_KEYS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_HARVEST, EVENT_PLANT, EVENT_SEASON_END, EVENT_WATER,
  EVENT_WEED,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_PAUSE, createInput, TOOL_HAND,
  TOOL_SHOVEL, TOOL_WATER,
} from './input.js';
import {
  createRenderer, hitTest, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
// Debug hook for automated play-tests: the live garden state.
window.__garden = world.state;
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, scene.tool, scene.selectedSeed, scene.pointer ?? { x: 0, y: 0, inside: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (px, py) => renderer.toField(px, py));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let tool = TOOL_HAND;
  let selectedSeed = 'radish';
  let accumulator = 0;
  let last = performance.now();
  // Every pointer press queues, so two quick clicks never lose one.
  const clickQueue = [];

  canvas.addEventListener('pointerdown', (event) => {
    sound.unlock();
    clickQueue.push(input.readPointer(event));
  });

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    tool = TOOL_HAND;
    selectedSeed = 'radish';
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, and harvest before day 14 ends.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    sound.day();
    announce(`Season over. You earned $${world.state.earned}. Best $${best}.`);
  }

  function settleDay() {
    const events = world.endDay();
    sound.day();
    if (events & EVENT_SEASON_END) endSeason();
    else announce(`Day ${world.state.day} of 14. ${world.state.weather[world.state.day - 1] === 'rain' ? 'Rain today - every bed is watered free.' : 'A sunny day.'}`);
  }

  /** Use the tool in hand on a bed: plant, water, clear or harvest. */
  function useBed(index) {
    const bed = world.state.beds[index];
    if (tool === TOOL_WATER) {
      if (world.water(index) & EVENT_WATER) sound.water();
      return;
    }
    if (tool === TOOL_SHOVEL) {
      if (bed.weed && world.clearWeed(index) & EVENT_WEED) sound.weed();
      else if (bed.aphids && world.clearAphids(index) & EVENT_WEED) sound.weed();
      return;
    }
    // Hand: harvest a ripe crop, else plant the selected seed.
    if (bed.crop !== null && bed.growth >= 1) {
      if (world.harvestBed(index) & EVENT_HARVEST) {
        sound.harvest();
        sound.coin();
        announce(`Harvested! Coins: $${world.state.coins}.`);
      }
      return;
    }
    if (bed.crop === null && world.plant(index, selectedSeed) & EVENT_PLANT) {
      sound.plant();
    }
  }

  function handleClick() {
    while (clickQueue.length > 0) {
      const point = clickQueue.shift();
      const hit = hitTest(world.state, selectedSeed, point.x, point.y);
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (screen !== SCREEN_PLAY || !hit) continue;
      if (hit.type === 'bed') useBed(hit.index);
      else if (hit.type === 'seed') selectedSeed = hit.key;
      else if (hit.type === 'buy') {
        if (world.buySeed(hit.key)) sound.coin();
      } else if (hit.type === 'tool') tool = hit.tool;
      else if (hit.type === 'endday') settleDay();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const toolKey = input.takeToolKey();
    const seedKey = input.takeSeedKey();
    if (toolKey) tool = toolKey;
    if (seedKey >= 0) selectedSeed = CROP_KEYS[seedKey];
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) settleDay();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, tool, selectedSeed, input.pointer);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunny Patch. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
