export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 12;

export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Ember Radish',
    seedCost: 8,
    sellPrice: 19,
    growDays: 2,
    regrowDays: 0,
    seasons: ['Spring', 'Autumn'],
    waterNeed: 22,
    color: '#d94848',
    leafColor: '#4c9442',
    icon: '🌺',
    desc: 'Crisp 2-day root for fast spring cash.',
  },
  dewberry: {
    id: 'dewberry',
    name: 'Dewberry Vine',
    seedCost: 18,
    sellPrice: 22,
    growDays: 3,
    regrowDays: 2,
    seasons: ['Spring', 'Summer'],
    waterNeed: 26,
    color: '#3f7de0',
    leafColor: '#3a7e4a',
    icon: '🫐',
    desc: 'Trellis vine that regrows every 2 days.',
  },
  melon: {
    id: 'melon',
    name: 'Sunpetal Melon',
    seedCost: 26,
    sellPrice: 64,
    growDays: 4,
    regrowDays: 0,
    seasons: ['Summer'],
    waterNeed: 30,
    color: '#f09c2b',
    leafColor: '#569c3e',
    icon: '🍈',
    desc: 'Heavy summer fruit with huge payoff.',
  },
  moonbell: {
    id: 'moonbell',
    name: 'Moonbell Blossom',
    seedCost: 22,
    sellPrice: 48,
    growDays: 3,
    regrowDays: 0,
    seasons: ['Spring', 'Summer', 'Autumn'],
    waterNeed: 20,
    color: '#a36ee8',
    leafColor: '#4a8b6c',
    icon: '🪻',
    desc: 'Aromatic bloom; boosts adjacent soil fertility.',
  },
  squash: {
    id: 'squash',
    name: 'Lantern Squash',
    seedCost: 30,
    sellPrice: 78,
    growDays: 5,
    regrowDays: 0,
    seasons: ['Autumn'],
    waterNeed: 24,
    color: '#e56e1e',
    leafColor: '#4e7d34',
    icon: '🎃',
    desc: 'Slow autumn heirloom prized at harvest fairs.',
  },
  frostmint: {
    id: 'frostmint',
    name: 'Frostmint Herb',
    seedCost: 16,
    sellPrice: 36,
    growDays: 3,
    regrowDays: 2,
    seasons: ['Autumn', 'Winter'],
    waterNeed: 16,
    color: '#5ec9c4',
    leafColor: '#387e7c',
    icon: '🌿',
    desc: 'Hardy cool-weather sprig; thrives in frost.',
  },
};

export const CROP_ORDER = ['radish', 'dewberry', 'moonbell', 'melon', 'squash', 'frostmint'];

export const WEATHER_INFO = {
  sun: { id: 'sun', label: 'Warm Sun', icon: '☀', drain: 22, rain: 0 },
  breeze: { id: 'breeze', label: 'Mild Breeze', icon: '🍃', drain: 16, rain: 0 },
  rain: { id: 'rain', label: 'Gentle Rain', icon: '🌧', drain: 0, rain: 42 },
  frost: { id: 'frost', label: 'Crisp Dew', icon: '❄', drain: 12, rain: 10 },
};

const BUYER_TITLES = [
  'Hearth Baker',
  'Village Apothecary',
  'Harvest Guild',
  'Tea House',
  'Lantern Inn',
];

export function generateMarketOrders(season, day, rng) {
  const seasonalPool = CROP_ORDER.filter((id) => CROPS[id].seasons.includes(season));
  const pool = seasonalPool.length > 0 ? seasonalPool : CROP_ORDER;
  const orders = [];
  for (let i = 0; i < 2; i++) {
    const cropId = pool[(Math.floor(rng() * pool.length) + i) % pool.length];
    const crop = CROPS[cropId];
    const qty = 2 + Math.floor(rng() * 3);
    const bonusMult = 1.4;
    const reward = Math.round(crop.sellPrice * qty * bonusMult);
    const buyer = BUYER_TITLES[(day + i) % BUYER_TITLES.length];
    orders.push({
      id: `${season}-${day}-${i}`,
      buyer,
      cropId,
      qty,
      reward,
      expiresDay: Math.min(DAYS_PER_SEASON, day + 3),
    });
  }
  return orders;
}
