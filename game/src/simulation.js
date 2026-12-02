import { CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, generateMarketOrders } from './crops.js';
import { GRID_COLS, GRID_ROWS, buildForecast, getCropStage, getCurrentWeather } from './state.js';
import { playGardenSound } from './audio.js';

export function showToast(state, msg) {
  state.toast = msg;
  state.toastTimer = 3.2;
}

export function spawnParticles(state, x, y, color, count = 8, kind = 'drop') {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * 0.85 + state.rng() * Math.PI * 0.7;
    const speed = 30 + state.rng() * 65;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      life: 0.45 + state.rng() * 0.35,
      maxLife: 0.8,
      color,
      kind,
      size: kind === 'drop' ? 3 : 3.5,
    });
  }
}

export function spawnPopup(state, x, y, text, color = '#fff7d6') {
  state.popups.push({ x, y, text, color, life: 1.15 });
}

export function refillWateringCan(state, x = 80, y = 120) {
  state.water = state.maxWater;
  playGardenSound('water', state.soundMuted);
  spawnParticles(state, x, y, '#4fb8eb', 12, 'drop');
  showToast(state, `Refilled watering can (${state.water}/${state.maxWater}).`);
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (state.gold < crop.seedCost) {
    showToast(state, `Need ${crop.seedCost}g for ${crop.name} seeds.`);
    return false;
  }
  state.gold -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.selectedSeed = cropId;
  state.toolId = 'seed';
  playGardenSound('coin', state.soundMuted);
  showToast(state, `Bought 1 ${crop.name} seed (-${crop.seedCost}g).`);
  return true;
}

export function sellCrop(state, cropId, qty = 1) {
  const available = state.harvest[cropId] ?? 0;
  if (available <= 0) return false;
  const count = Math.min(available, qty);
  const crop = CROPS[cropId];
  const season = SEASONS[state.seasonIndex];
  const bonus = state.forecast[state.day - 1]?.marketFair ? 1.2 : 1.0;
  const seasonBonus = crop.seasons.includes(season) ? 1.0 : 1.1;
  const earned = Math.round(crop.sellPrice * count * bonus * seasonBonus);
  state.harvest[cropId] -= count;
  state.gold += earned;
  playGardenSound('coin', state.soundMuted);
  showToast(state, `Sold ${count}× ${crop.name} for +${earned}g.`);
  return true;
}

export function sellAllHarvest(state) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const qty = state.harvest[id] ?? 0;
    if (qty > 0) {
      total += CROPS[id].sellPrice * qty;
      count += qty;
      state.harvest[id] = 0;
    }
  }
  if (count === 0) {
    showToast(state, 'Harvest basket is empty.');
    return false;
  }
  if (state.forecast[state.day - 1]?.marketFair) {
    total = Math.round(total * 1.2);
  }
  state.gold += total;
  playGardenSound('coin', state.soundMuted);
  showToast(state, `Sold ${count} harvested crops for +${total}g!`);
  return true;
}

export function fulfillOrder(state, orderId) {
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return false;
  const order = state.orders[idx];
  if ((state.harvest[order.cropId] ?? 0) < order.qty) {
    showToast(state, `Need ${order.qty}× ${CROPS[order.cropId].name} to fill order.`);
    return false;
  }
  state.harvest[order.cropId] -= order.qty;
  state.gold += order.reward;
  state.orders.splice(idx, 1);
  const fresh = generateMarketOrders(SEASONS[state.seasonIndex], state.day, state.rng);
  state.orders.push(fresh[0]);
  playGardenSound('coin', state.soundMuted);
  showToast(state, `${order.buyer} order complete! +${order.reward}g`);
  return true;
}

export function buyMulch(state) {
  if (state.gold < 18) {
    showToast(state, 'Need 18g to buy Rich Mulch.');
    return false;
  }
  state.gold -= 18;
  state.mulch += 3;
  state.toolId = 'mulch';
  playGardenSound('coin', state.soundMuted);
  showToast(state, 'Bought 3 Rich Mulch (+fertility & moisture retention).');
  return true;
}

export function upgradeWateringCan(state) {
  if (state.canTier >= 2) {
    showToast(state, 'Brass Sprayer Can is already max tier!');
    return false;
  }
  if (state.gold < 95) {
    showToast(state, 'Need 95g to upgrade to Brass Sprayer Can.');
    return false;
  }
  state.gold -= 95;
  state.canTier = 2;
  state.maxWater = 24;
  state.water = 24;
  playGardenSound('coin', state.soundMuted);
  showToast(state, 'Upgraded to Brass Sprayer Can! Waters 3 beds at once.');
  return true;
}

function waterSingleBed(state, bed, center) {
  bed.moisture = Math.min(100, bed.moisture + 42);
  bed.wateredToday = true;
  if (center) {
    spawnParticles(state, center.x, center.y, '#4eb4e8', 11, 'drop');
  }
}

export function applyToolToBed(state, bedIdx, bedCenter) {
  const bed = state.beds[bedIdx];
  if (!bed) return false;
  const season = SEASONS[state.seasonIndex];

  if (state.toolId === 'water') {
    if (state.water <= 0) {
      showToast(state, 'Watering can empty! Click the stone well on the left.');
      return false;
    }
    state.water -= 1;
    state.waterSplashTimer = 0.35;
    waterSingleBed(state, bed, bedCenter);
    if (state.canTier >= 2) {
      const neighbors = [bedIdx - 1, bedIdx + 1].filter(
        (n) => n >= 0 && n < state.beds.length && Math.floor(n / GRID_COLS) === bed.row,
      );
      for (const n of neighbors) {
        waterSingleBed(state, state.beds[n], null);
      }
    }
    playGardenSound('water', state.soundMuted);
    return true;
  }

  if (state.toolId === 'seed') {
    if (bed.weeds) {
      showToast(state, 'Clear weeds with the Trowel (5) first.');
      return false;
    }
    if (bed.cropId) {
      showToast(state, 'This bed already has a plant.');
      return false;
    }
    const seedId = state.selectedSeed;
    if ((state.seeds[seedId] ?? 0) <= 0) {
      showToast(state, `Out of ${CROPS[seedId].name} seeds — buy more on the left.`);
      return false;
    }
    state.seeds[seedId] -= 1;
    bed.cropId = seedId;
    bed.daysGrown = 0;
    bed.withered = false;
    playGardenSound('plant', state.soundMuted);
    if (bedCenter) {
      spawnParticles(state, bedCenter.x, bedCenter.y, '#7c5634', 8, 'crumb');
    }
    const inSeason = CROPS[seedId].seasons.includes(season);
    if (!inSeason) {
      showToast(state, `Planted ${CROPS[seedId].name} (out of season: grows slower!).`);
    }
    return true;
  }

  if (state.toolId === 'harvest') {
    if (!bed.cropId || bed.withered) {
      showToast(state, 'Nothing ripe to harvest in this bed.');
      return false;
    }
    const crop = CROPS[bed.cropId];
    if (getCropStage(bed) < 4) {
      showToast(state, `${crop.name} needs ${crop.growDays - bed.daysGrown} more day(s).`);
      return false;
    }
    const bonusYield = bed.fertility >= 80 && state.rng() < 0.45 ? 2 : 1;
    state.harvest[bed.cropId] = (state.harvest[bed.cropId] ?? 0) + bonusYield;
    state.totalHarvested += bonusYield;
    bed.fertility = Math.max(15, bed.fertility - 14);
    bed.mulched = false;
    if (crop.regrowDays > 0) {
      bed.daysGrown = crop.growDays - crop.regrowDays;
    } else {
      bed.cropId = null;
      bed.daysGrown = 0;
    }
    playGardenSound('harvest', state.soundMuted);
    if (bedCenter) {
      spawnParticles(state, bedCenter.x, bedCenter.y, crop.color, 12, 'spark');
      spawnPopup(state, bedCenter.x, bedCenter.y - 18, `+${bonusYield} ${crop.name}`, '#fff4be');
    }
    return true;
  }

  if (state.toolId === 'mulch') {
    if (state.mulch <= 0) {
      showToast(state, 'No Rich Mulch left — buy more in Shed & Care.');
      return false;
    }
    if (bed.mulched && bed.fertility >= 95) {
      showToast(state, 'This bed is already richly mulched.');
      return false;
    }
    state.mulch -= 1;
    bed.mulched = true;
    bed.fertility = Math.min(100, bed.fertility + 35);
    playGardenSound('plant', state.soundMuted);
    if (bedCenter) {
      spawnParticles(state, bedCenter.x, bedCenter.y, '#8a6234', 9, 'crumb');
      spawnPopup(state, bedCenter.x, bedCenter.y - 16, '+Fertility', '#c8f09c');
    }
    return true;
  }

  if (state.toolId === 'trowel') {
    if (bed.weeds) {
      bed.weeds = false;
      state.mulch += 1;
      playGardenSound('plant', state.soundMuted);
      if (bedCenter) spawnPopup(state, bedCenter.x, bedCenter.y - 14, '+1 Mulch', '#bfe697');
      return true;
    }
    if (bed.cropId) {
      bed.cropId = null;
      bed.daysGrown = 0;
      bed.withered = false;
      playGardenSound('plant', state.soundMuted);
      showToast(state, 'Cleared bed with trowel.');
      return true;
    }
    return false;
  }

  return false;
}

export function advanceDay(state) {
  const todayWeather = getCurrentWeather(state);
  const season = SEASONS[state.seasonIndex];
  let grownCount = 0;
  let witheredCount = 0;

  // Moonbell adjacent fertility boost
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    if (bed.cropId === 'moonbell' && !bed.withered) {
      const r = bed.row;
      const c = bed.col;
      const adj = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ];
      for (const [nr, nc] of adj) {
        if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
          const nb = state.beds[nr * GRID_COLS + nc];
          nb.fertility = Math.min(100, nb.fertility + 4);
        }
      }
    }
  }

  for (const bed of state.beds) {
    // Rain adds moisture overnight, otherwise sun/breeze drains soil
    if (todayWeather.rain > 0) {
      bed.moisture = Math.min(100, bed.moisture + todayWeather.rain);
    } else {
      const retention = bed.mulched ? 0.6 : 1.0;
      const cropDrain = bed.cropId && !bed.withered ? Math.round(CROPS[bed.cropId].waterNeed * 0.45) : 0;
      bed.moisture = Math.max(0, bed.moisture - Math.round((todayWeather.drain + cropDrain) * retention));
    }

    if (bed.cropId && !bed.withered) {
      const crop = CROPS[bed.cropId];
      const inSeason = crop.seasons.includes(season);
      const hasWater = bed.wateredToday || todayWeather.rain > 0 || bed.moisture >= 35;

      if (hasWater) {
        const speed = inSeason ? 1 : state.rng() < 0.5 ? 1 : 0;
        if (bed.daysGrown < crop.growDays && speed > 0) {
          bed.daysGrown += 1;
          grownCount += 1;
        }
      } else if (!inSeason && bed.moisture < 12) {
        bed.withered = true;
        witheredCount += 1;
      }
    } else if (!bed.cropId && !bed.weeds && state.rng() < 0.06) {
      bed.weeds = true;
    }

    bed.wateredToday = false;
  }

  state.day += 1;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    if (state.seasonIndex === 0) state.year += 1;
    const newSeason = SEASONS[state.seasonIndex];
    state.forecast = buildForecast(newSeason, state.rng);
    state.orders = generateMarketOrders(newSeason, 1, state.rng);
    showToast(state, `${newSeason} has arrived! New seasonal crops & forecast ready.`);
  } else {
    state.orders = state.orders.filter((o) => o.expiresDay >= state.day);
    while (state.orders.length < 2) {
      state.orders.push(generateMarketOrders(SEASONS[state.seasonIndex], state.day, state.rng)[0]);
    }
    const summary = [`Day ${state.day} (${getCurrentWeather(state).label})`];
    if (grownCount > 0) summary.push(`${grownCount} crop(s) grew`);
    if (witheredCount > 0) summary.push(`${witheredCount} withered`);
    showToast(state, summary.join(' · '));
  }

  playGardenSound('dawn', state.soundMuted);
}
