import { CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, WEATHER_INFO, generateMarketOrders } from './crops.js';

export const GRID_COLS = 6;
export const GRID_ROWS = 4;

export const TOOLS = [
  { id: 'water', name: 'Watering Can', key: '1', icon: '🚿' },
  { id: 'seed', name: 'Plant Seed', key: '2', icon: '🌱' },
  { id: 'harvest', name: 'Harvest', key: '3', icon: '🧺' },
  { id: 'mulch', name: 'Rich Mulch', key: '4', icon: '🍂' },
  { id: 'trowel', name: 'Trowel', key: '5', icon: '⛏' },
];

export function createPrng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildForecast(season, rng) {
  const days = [];
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const roll = rng();
    let weather = 'sun';
    if (season === 'Spring') {
      weather = roll < 0.34 ? 'rain' : roll < 0.65 ? 'breeze' : 'sun';
    } else if (season === 'Summer') {
      weather = roll < 0.18 ? 'rain' : roll < 0.4 ? 'breeze' : 'sun';
    } else if (season === 'Autumn') {
      weather = roll < 0.3 ? 'rain' : roll < 0.72 ? 'breeze' : 'sun';
    } else {
      weather = roll < 0.45 ? 'frost' : roll < 0.75 ? 'breeze' : 'rain';
    }
    days.push({
      day: d,
      weather,
      marketFair: d === 6 || d === 12,
    });
  }
  return days;
}

export function createEmptyBed(row, col) {
  return {
    row,
    col,
    moisture: 48,
    fertility: 55,
    mulched: false,
    wateredToday: false,
    cropId: null,
    daysGrown: 0,
    withered: false,
    weeds: false,
  };
}

export function getCropStage(bed) {
  if (!bed.cropId) return 0;
  if (bed.withered) return -1;
  const crop = CROPS[bed.cropId];
  if (bed.daysGrown >= crop.growDays) return 4;
  if (bed.daysGrown === 0) return 1;
  const ratio = bed.daysGrown / crop.growDays;
  return ratio < 0.55 ? 2 : 3;
}

export function createInitialState(seed = 42) {
  const rng = createPrng(seed);
  const beds = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      beds.push(createEmptyBed(r, c));
    }
  }
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = 0;
    harvest[id] = 0;
  }
  seeds.radish = 6;
  seeds.dewberry = 3;
  seeds.moonbell = 2;

  const seasonIndex = 0;
  const forecast = buildForecast(SEASONS[seasonIndex], rng);

  return {
    seed,
    rng,
    year: 1,
    seasonIndex,
    day: 1,
    gold: 120,
    canTier: 1,
    water: 16,
    maxWater: 16,
    mulch: 3,
    toolId: 'water',
    selectedSeed: 'radish',
    hoverBed: 0,
    cursorX: 340,
    cursorY: 260,
    beds,
    seeds,
    harvest,
    forecast,
    orders: generateMarketOrders(SEASONS[seasonIndex], 1, rng),
    particles: [],
    popups: [],
    toast: 'Welcome to Verdant Hearth! Plant seeds, water beds, and watch the season calendar.',
    toastTimer: 4,
    soundMuted: false,
    totalHarvested: 0,
    time: 0,
    waterSplashTimer: 0,
  };
}

export function getCurrentWeather(state) {
  const entry = state.forecast[state.day - 1];
  return WEATHER_INFO[entry?.weather ?? 'sun'];
}
