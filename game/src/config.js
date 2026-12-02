// Every tuning number and colour for Sunny Patch, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A season lasts this many days; the game ends when the last day ends. */
export const SEASON_DAYS = 14;
export const SEASON_NAME = 'Spring';

/** Coins the gardener starts with. */
export const START_COINS = 20;

/** How much water a watering action adds to a bed (0-100 scale). */
export const WATER_PER_POUR = 45;
/** A bed drier than this cannot grow today; it shows dry, cracked soil. */
export const THIRSTY_BELOW = 30;
/** Water lost by every bed when a day ends. */
export const DAILY_DRYING = 25;

/** Chance a bed grows a weed when a day ends. */
export const WEED_CHANCE = 0.22;
/** A weedy bed grows at half speed until the weed is cleared. */
export const WEED_GROWTH = 0.5;
/** Chance a ready-ish crop gets aphids when a day ends. */
export const APHID_CHANCE = 0.12;

/** Chance of rain on a day; rain waters every bed for free. */
export const RAIN_CHANCE = 0.2;

/**
 * The four crops. days: days of watered growth to ripen. price: coins a
 * harvest pays. seedCost: coins to buy one seed. bonusDays: the days of the
 * season when this crop is the season's star and pays 1.5x.
 */
export const CROPS = {
  radish: {
    name: 'Radish', days: 2, price: 6, seedCost: 2, startSeeds: 6,
    bonusDays: [1, 2, 3, 4, 5], fruit: '#e5536b', leaf: '#58a34c',
  },
  lettuce: {
    name: 'Lettuce', days: 3, price: 10, seedCost: 3, startSeeds: 5,
    bonusDays: [4, 5, 6, 7, 8], fruit: '#7cc24a', leaf: '#4c8a3f',
  },
  tomato: {
    name: 'Tomato', days: 4, price: 16, seedCost: 5, startSeeds: 4,
    bonusDays: [7, 8, 9, 10, 11], fruit: '#e23b2e', leaf: '#3e7d32',
  },
  pumpkin: {
    name: 'Pumpkin', days: 5, price: 26, seedCost: 8, startSeeds: 3,
    bonusDays: [10, 11, 12, 13, 14], fruit: '#f08a1d', leaf: '#2f6b2a',
  },
};
export const CROP_KEYS = ['radish', 'lettuce', 'tomato', 'pumpkin'];

/** Growth stages, as fractions of a crop's ripening time. */
export const STAGES = [
  { name: 'Seed', until: 0.0 },
  { name: 'Sprout', until: 0.25 },
  { name: 'Growing', until: 0.5 },
  { name: 'Flowering', until: 0.75 },
  { name: 'Ready', until: 1.0 },
];

/** The six beds: two rows of three, laid out by the renderer. */
export const BED_COUNT = 6;

export const PALETTE = {
  backdrop: '#1d2b1a',
  sky: '#bfe3a8',
  grass: '#7cbf5e',
  grassDark: '#68ad4e',
  soil: '#6b4a2f',
  soilWet: '#4e331f',
  soilDry: '#8a6a45',
  bedEdge: '#4a2f1c',
  panel: '#f7f0dc',
  panelEdge: '#c9b98a',
  text: '#2e3d24',
  muted: '#6b7a5e',
  gold: '#f2c94c',
  water: '#4fa8e0',
  weed: '#3f7d33',
  button: '#58a34c',
  buttonEdge: '#3e7d32',
  danger: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest total is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-patch.best-coins';
