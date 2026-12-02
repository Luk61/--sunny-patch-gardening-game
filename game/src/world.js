// The garden's rules and state, with no drawing and no browser in it: the
// beds, the crops growing in them, soil water that carries between days,
// weeds and aphids, the seed and harvest inventories, and the season's
// calendar. step() advances one fixed step; endDay() settles a day.

import {
  APHID_CHANCE, BED_COUNT, CROPS, CROP_KEYS, DAILY_DRYING, RAIN_CHANCE,
  SEASON_DAYS, START_COINS, THIRSTY_BELOW, WATER_PER_POUR, WEED_CHANCE,
  WEED_GROWTH,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WEED = 8;
export const EVENT_SEASON_END = 16;

export function stageOf(crop, growth) {
  if (growth >= 1) return 4;
  if (growth >= 0.75) return 3;
  if (growth >= 0.5) return 2;
  if (growth >= 0.25) return 1;
  return 0;
}

export function isBonusDay(cropKey, day) {
  return CROPS[cropKey].bonusDays.includes(day);
}

export function createWorld(random) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    beds.push({ crop: null, growth: 0, water: 40, weed: false, aphids: false });
  }
  const seeds = {};
  const harvest = {};
  for (const key of CROP_KEYS) {
    seeds[key] = CROPS[key].startSeeds;
    harvest[key] = 0;
  }
  // The season's weather, rolled once at the start so the calendar is fixed.
  const weather = [];
  for (let day = 1; day <= SEASON_DAYS; day += 1) {
    weather.push(random() < RAIN_CHANCE ? 'rain' : 'sun');
  }
  const state = {
    beds, seeds, harvest, weather,
    day: 1, coins: START_COINS, earned: 0, harvested: 0, planted: 0,
    over: false,
  };

  function reset() {
    for (const bed of beds) {
      bed.crop = null;
      bed.growth = 0;
      bed.water = 40;
      bed.weed = false;
      bed.aphids = false;
    }
    for (const key of CROP_KEYS) {
      seeds[key] = CROPS[key].startSeeds;
      harvest[key] = 0;
    }
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.planted = 0;
    state.over = false;
  }

  /** Plant the selected seed in an empty bed. Returns an event flag. */
  function plant(bedIndex, cropKey) {
    const bed = beds[bedIndex];
    if (!bed || bed.crop !== null || seeds[cropKey] <= 0) return 0;
    bed.crop = cropKey;
    bed.growth = 0;
    seeds[cropKey] -= 1;
    state.planted += 1;
    return EVENT_PLANT;
  }

  /** Pour the watering can on a bed. Returns an event flag. */
  function water(bedIndex) {
    const bed = beds[bedIndex];
    if (!bed) return 0;
    bed.water = Math.min(100, bed.water + WATER_PER_POUR);
    return EVENT_WATER;
  }

  /** Pull a weed out of a bed. Returns an event flag. */
  function clearWeed(bedIndex) {
    const bed = beds[bedIndex];
    if (!bed || !bed.weed) return 0;
    bed.weed = false;
    return EVENT_WEED;
  }

  /** Shoo aphids off a bed. Returns an event flag. */
  function clearAphids(bedIndex) {
    const bed = beds[bedIndex];
    if (!bed || !bed.aphids) return 0;
    bed.aphids = false;
    return EVENT_WEED;
  }

  /** Harvest a ripe crop. Pays its price, 1.5x on its bonus days. */
  function harvestBed(bedIndex) {
    const bed = beds[bedIndex];
    if (!bed || bed.crop === null || bed.growth < 1) return 0;
    const crop = CROPS[bed.crop];
    const bonus = isBonusDay(bed.crop, state.day);
    const pay = bonus ? Math.round(crop.price * 1.5) : crop.price;
    state.coins += pay;
    state.earned += pay;
    state.harvested += 1;
    harvest[bed.crop] += 1;
    bed.crop = null;
    bed.growth = 0;
    bed.weed = false;
    bed.aphids = false;
    return EVENT_HARVEST;
  }

  /** Buy one seed of a crop, if the gardener can afford it. */
  function buySeed(cropKey) {
    const crop = CROPS[cropKey];
    if (state.coins < crop.seedCost) return 0;
    state.coins -= crop.seedCost;
    seeds[cropKey] += 1;
    return EVENT_PLANT;
  }

  /**
   * Settle the day: watered crops grow, soil dries, rain waters everything,
   * weeds and aphids may appear, and the calendar moves on. When the last
   * day ends the season is over.
   */
  function endDay() {
    if (state.over) return EVENT_SEASON_END;
    const raining = weather[state.day - 1] === 'rain';
    for (const bed of beds) {
      if (raining) bed.water = 100;
      if (bed.crop !== null && bed.growth < 1) {
        if (bed.water >= THIRSTY_BELOW) {
          let gain = 1 / CROPS[bed.crop].days;
          if (bed.weed) gain *= WEED_GROWTH;
          if (bed.aphids) gain *= WEED_GROWTH;
          bed.growth = Math.min(1, bed.growth + gain);
        }
      }
      bed.water = Math.max(0, bed.water - DAILY_DRYING);
      if (random() < WEED_CHANCE) bed.weed = true;
      if (bed.crop !== null && bed.growth >= 0.5 && random() < APHID_CHANCE) {
        bed.aphids = true;
      }
    }
    if (state.day >= SEASON_DAYS) {
      state.over = true;
      return EVENT_SEASON_END;
    }
    state.day += 1;
    return 0;
  }

  function step() {
    return 0;
  }

  reset();
  return {
    state, reset, step, plant, water, clearWeed, clearAphids, harvestBed,
    buySeed, endDay,
  };
}
