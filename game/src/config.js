// Mallowmere Garden — config: every number the game balances on.
// One place for crops, seasons, tools, the field and the goal, so tuning
// never means hunting through the world or the renderer.
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;

export const FIELD = {
  beds: 4, // rows of beds
  plotsPerBed: 4, // plots in each bed
  plot: 96, // plot square, px
  gapX: 18,
  gapY: 16,
  originX: 48,
  originY: 118,
};

export const SEASON_LENGTH = 10; // days in a season
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8ff' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#aee3ff' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#ffd9a8' },
  { id: 'winter', name: 'Winter', color: '#7fb2d9', sky: '#dfe9f2' },
];
export const YEAR_DAYS = SEASON_LENGTH * SEASONS.length;

// A crop: days to grow (watered days), seed price, base sale price,
// the season that pays a bonus for it, and its look.
export const CROPS = {
  lettuce: {
    id: 'lettuce', name: 'Lettuce', emoji: '🥬', seedCost: 2, sellPrice: 6,
    growDays: 3, season: 'spring', leaf: '#5da83c', fruit: '#8fd35a',
    blurb: 'Quick and thrifty. Loves Spring.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', emoji: '🌻', seedCost: 4, sellPrice: 12,
    growDays: 4, season: 'summer', leaf: '#4c8f2f', fruit: '#f7c948',
    blurb: 'Tall and sunny. Loves Summer.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', emoji: '🍅', seedCost: 5, sellPrice: 16,
    growDays: 5, season: 'autumn', leaf: '#3f7d33', fruit: '#e23b2e',
    blurb: 'Slow vine, rich fruit. Loves Autumn.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', emoji: '🎃', seedCost: 8, sellPrice: 30,
    growDays: 7, season: 'autumn', leaf: '#2f6b2a', fruit: '#ef7d1a',
    blurb: 'The long bet. Loves Autumn.',
  },
};
export const CROP_ORDER = ['lettuce', 'sunflower', 'tomato', 'pumpkin'];
export const SEASON_BONUS = 1.5; // sale multiplier in a crop's favourite season
export const OUT_OF_SEASON_SLOW = 2; // watered days needed per growth stage out of season

export const TOOLS = {
  hoe: { id: 'hoe', name: 'Hoe', key: '1', emoji: '⛏️', blurb: 'Till grass' },
  seeds: { id: 'seeds', name: 'Plant', key: '2', emoji: '🌱', blurb: 'Sow a seed' },
  water: { id: 'water', name: 'Watering Can', key: '3', emoji: '🚿', blurb: 'Water soil' },
  harvest: { id: 'harvest', name: 'Harvest', key: '4', emoji: '🧺', blurb: 'Pick ripe' },
};
export const TOOL_ORDER = ['hoe', 'seeds', 'water', 'harvest'];

export const START_COINS = 40;
export const START_SEEDS = { lettuce: 4, sunflower: 2, tomato: 2, pumpkin: 1 };
export const GOAL_COINS = 150; // earn this much, over all sales, to win the season
export const RAIN_CHANCE = 0.25; // chance a new day dawns rainy (waters every plot)
export const BEST_KEY = 'mallowmere-best';
