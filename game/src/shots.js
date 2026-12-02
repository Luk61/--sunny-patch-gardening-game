// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh garden, steered by a simple autopilot
// (plant every bed with a different crop, water them all, end days so the
// crops reach different stages), so each frame is what a real game looks
// like and the same seed always gives the same frame. The play scene is
// staged so every required element is on screen: beds with crops at several
// stages of growth, a watering can in hand, the seed and harvest
// inventories, and the season's calendar.

import { CROP_KEYS } from './config.js';
import { EVENT_SEASON_END } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant each bed with a different crop and water it. */
function plantAndWater(world) {
  for (let i = 0; i < 6; i += 1) {
    world.plant(i, CROP_KEYS[i % CROP_KEYS.length]);
    world.water(i);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw and the tool and seed to show.
 * The play scene keeps the watering can in hand, over the first bed.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'harvest') {
    // Title scene: a half-grown garden behind the title panel.
    plantAndWater(world);
    world.endDay();
    world.water(0);
    world.water(1);
    world.water(2);
    world.endDay();
    world.water(3);
    world.water(4);
    world.water(5);
    return { screen: SCREEN_TITLE, best: 0, tool: 'water', selectedSeed: 'radish', pointer: null };
  }
  plantAndWater(world);
  if (name === 'harvest') {
    // Mid-season harvest shot: six watered days, two beds already
    // harvested (so the harvest inventory is non-empty), the rest ripe.
    // Pests are tidied away for a clean photo; the real game still grows
    // them on every endDay.
    for (let day = 0; day < 6; day += 1) {
      for (let i = 0; i < 6; i += 1) world.water(i);
      world.endDay();
    }
    world.harvestBed(0);
    world.harvestBed(1);
    for (let i = 2; i < 6; i += 1) world.water(i);
    for (const bed of world.state.beds) {
      bed.weed = false;
      bed.aphids = false;
    }
    const bed = { x: 232 + 2 * 344 + 160, y: 76 + 116 };
    return {
      screen: SCREEN_PLAY, best: world.state.earned, tool: 'hand',
      selectedSeed: 'pumpkin', pointer: { x: bed.x, y: bed.y - 40, inside: true },
    };
  }
  if (name === 'end') {
    // Play to the end of the season, harvesting anything ripe on the way,
    // but leave the last two beds unharvested so ripe crops still show
    // behind the season-over panel.
    for (let day = 0; day < 14; day += 1) {
      for (let i = 0; i < 6; i += 1) {
        world.water(i);
        if (i < 4) world.harvestBed(i);
      }
      if (world.endDay() & EVENT_SEASON_END) break;
    }
    for (let i = 0; i < 4; i += 1) world.harvestBed(i);
    return { screen: SCREEN_OVER, best: world.state.earned, tool: 'hand', selectedSeed: 'tomato', pointer: null };
  }
  // Play scene: four watered days, so the fast crops are ripe, the slow
  // ones are flowering, and one bed stays thirsty for contrast. The
  // watering can hovers over the first bed, mid-pour. Pests are tidied
  // away for a clean photo: with the old staging three beds carried
  // WEEDS!/APHIDS! warnings across their plants.
  for (let day = 0; day < 4; day += 1) {
    for (let i = 0; i < 6; i += 1) world.water(i);
    world.endDay();
  }
  for (const bed of world.state.beds) {
    bed.weed = false;
    bed.aphids = false;
  }
  world.water(0);
  world.water(1);
  world.water(2);
  world.water(4);
  world.water(5);
  world.harvestBed(0);
  world.plant(0, 'lettuce');
  const bed = { x: 232 + 160, y: 76 + 116 };
  return {
    screen: SCREEN_PLAY, best: world.state.earned, tool: 'water',
    selectedSeed: 'tomato', pointer: { x: bed.x, y: bed.y - 40, inside: true },
  };
}
