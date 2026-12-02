import { SEASONS, generateMarketOrders } from './crops.js';
import { buildForecast, createInitialState } from './state.js';
import { getBedCenter, renderGarden } from './renderer.js';
import { bindGardenInputs } from './input.js';
import { spawnParticles, spawnPopup, showToast } from './simulation.js';
import { bindStaticUiEvents, syncUi } from './ui.js';

function seedStarterPlot(state) {
  state.beds[7].cropId = 'radish';
  state.beds[7].daysGrown = 1;
  state.beds[7].moisture = 78;
  state.beds[7].wateredToday = true;

  state.beds[8].cropId = 'dewberry';
  state.beds[8].daysGrown = 1;
  state.beds[8].moisture = 74;

  state.beds[13].cropId = 'moonbell';
  state.beds[13].daysGrown = 0;
  state.beds[13].moisture = 68;
}

function applyShowcaseScene(state, canvas, shot) {
  if (shot === 'spring') {
    state.seasonIndex = 0;
    state.day = 5;
    state.gold = 186;
    state.water = 13;
    state.toolId = 'water';
    state.waterSplashTimer = 0.28;
    state.forecast = buildForecast('Spring', state.rng);
    state.orders = generateMarketOrders('Spring', 5, state.rng);
    state.seeds = { radish: 5, dewberry: 4, moonbell: 3, melon: 2, squash: 0, frostmint: 1 };
    state.harvest = { radish: 4, dewberry: 2, moonbell: 1, melon: 0, squash: 0, frostmint: 0 };

    const layout = [
      ['radish', 2, 85, true], ['radish', 2, 82, true], ['dewberry', 3, 88, true], ['dewberry', 2, 74, false], ['moonbell', 3, 80, true], ['radish', 1, 66, false],
      ['radish', 1, 72, false], ['dewberry', 3, 90, true], ['moonbell', 3, 86, true], ['radish', 2, 78, true], ['dewberry', 1, 62, false], ['moonbell', 2, 75, false],
      ['moonbell', 1, 70, false], ['radish', 0, 58, false], ['dewberry', 2, 82, true], ['radish', 2, 84, true], ['moonbell', 0, 64, false], ['radish', 1, 69, false],
      [null, 0, 46, false], ['dewberry', 0, 65, false], ['radish', 2, 88, true], [null, 0, 40, false], ['moonbell', 2, 77, false], [null, 0, 52, false],
    ];
    layout.forEach(([cropId, daysGrown, moisture, mulched], i) => {
      state.beds[i].cropId = cropId;
      state.beds[i].daysGrown = daysGrown;
      state.beds[i].moisture = moisture;
      state.beds[i].mulched = mulched;
      state.beds[i].fertility = mulched ? 86 : 58;
      state.beds[i].wateredToday = moisture >= 75;
    });
    state.hoverBed = 9;
    const ctr = getBedCenter(canvas, 9);
    state.cursorX = ctr.x + 12;
    state.cursorY = ctr.y - 6;
    spawnParticles(state, ctr.x - 10, ctr.y + 4, '#5cc2f2', 10, 'drop');
    showToast(state, 'Spring Day 5 · Watering Ember Radishes before tomorrow’s Market Fair!');
  } else if (shot === 'summer') {
    state.seasonIndex = 1;
    state.day = 6;
    state.year = 1;
    state.gold = 342;
    state.canTier = 2;
    state.maxWater = 24;
    state.water = 19;
    state.toolId = 'harvest';
    state.forecast = buildForecast('Summer', state.rng);
    state.orders = generateMarketOrders('Summer', 6, state.rng);
    state.seeds = { radish: 2, dewberry: 6, moonbell: 4, melon: 5, squash: 1, frostmint: 0 };
    state.harvest = { radish: 1, dewberry: 5, moonbell: 3, melon: 3, squash: 0, frostmint: 0 };

    const layout = [
      ['melon', 4, 82, true], ['melon', 3, 76, true], ['dewberry', 3, 86, true], ['moonbell', 3, 84, true], ['melon', 2, 70, false], ['dewberry', 2, 72, false],
      ['dewberry', 3, 90, true], ['melon', 4, 88, true], ['moonbell', 3, 80, true], ['melon', 4, 85, true], ['dewberry', 3, 82, true], ['melon', 1, 64, false],
      ['melon', 2, 74, false], ['moonbell', 2, 78, false], ['dewberry', 3, 86, true], ['melon', 3, 81, true], ['moonbell', 1, 65, false], ['dewberry', 1, 62, false],
      ['melon', 0, 68, false], ['dewberry', 2, 74, false], ['melon', 4, 91, true], ['moonbell', 3, 84, true], [null, 0, 50, false], ['melon', 1, 60, false],
    ];
    layout.forEach(([cropId, daysGrown, moisture, mulched], i) => {
      state.beds[i].cropId = cropId;
      state.beds[i].daysGrown = daysGrown;
      state.beds[i].moisture = moisture;
      state.beds[i].mulched = mulched;
    });
    state.hoverBed = 7;
    const ctr = getBedCenter(canvas, 7);
    state.cursorX = ctr.x;
    state.cursorY = ctr.y;
    spawnPopup(state, ctr.x, ctr.y - 20, '+2 Sunpetal Melon', '#fff2a6');
    showToast(state, 'Summer Market Fair (+20%) · Sunpetal Melons ripe for harvest!');
  } else if (shot === 'autumn') {
    state.seasonIndex = 2;
    state.day = 9;
    state.year = 1;
    state.gold = 518;
    state.canTier = 2;
    state.maxWater = 24;
    state.water = 22;
    state.toolId = 'water';
    state.waterSplashTimer = 0.25;
    state.forecast = buildForecast('Autumn', state.rng);
    state.forecast[8].weather = 'rain';
    state.orders = generateMarketOrders('Autumn', 9, state.rng);
    state.seeds = { radish: 4, dewberry: 1, moonbell: 3, melon: 0, squash: 6, frostmint: 5 };
    state.harvest = { radish: 3, dewberry: 0, moonbell: 2, melon: 1, squash: 4, frostmint: 3 };

    const layout = [
      ['squash', 5, 92, true], ['squash', 4, 88, true], ['frostmint', 3, 90, true], ['radish', 2, 84, false], ['moonbell', 3, 88, true], ['squash', 3, 82, true],
      ['frostmint', 3, 94, true], ['squash', 5, 95, true], ['radish', 2, 86, false], ['squash', 2, 79, true], ['frostmint', 2, 85, false], ['moonbell', 2, 80, false],
      ['squash', 1, 77, false], ['frostmint', 3, 91, true], ['squash', 5, 93, true], ['radish', 1, 74, false], ['squash', 4, 89, true], ['frostmint', 1, 78, false],
      ['radish', 0, 72, false], ['moonbell', 1, 75, false], ['squash', 0, 76, false], ['frostmint', 3, 90, true], ['squash', 3, 86, true], [null, 0, 68, false],
    ];
    layout.forEach(([cropId, daysGrown, moisture, mulched], i) => {
      state.beds[i].cropId = cropId;
      state.beds[i].daysGrown = daysGrown;
      state.beds[i].moisture = moisture;
      state.beds[i].mulched = mulched;
    });
    state.hoverBed = 14;
    const ctr = getBedCenter(canvas, 14);
    state.cursorX = ctr.x + 10;
    state.cursorY = ctr.y - 8;
    showToast(state, 'Autumn Rain Day 9 · Soil moisture replenished & Lantern Squash glowing!');
  } else if (shot === 'winter') {
    state.seasonIndex = 3;
    state.day = 11;
    state.year = 1;
    state.gold = 764;
    state.canTier = 2;
    state.maxWater = 24;
    state.water = 24;
    state.toolId = 'mulch';
    state.mulch = 7;
    state.forecast = buildForecast('Winter', state.rng);
    state.orders = generateMarketOrders('Winter', 11, state.rng);
    state.seeds = { radish: 3, dewberry: 2, moonbell: 2, melon: 1, squash: 2, frostmint: 8 };
    state.harvest = { radish: 2, dewberry: 1, moonbell: 2, melon: 0, squash: 3, frostmint: 7 };

    const layout = [
      ['frostmint', 3, 84, true], ['frostmint', 3, 82, true], ['frostmint', 2, 78, true], ['frostmint', 3, 86, true], ['frostmint', 1, 74, true], ['frostmint', 3, 88, true],
      ['frostmint', 2, 80, true], ['frostmint', 3, 90, true], ['frostmint', 3, 85, true], ['frostmint', 2, 79, true], ['frostmint', 3, 86, true], ['frostmint', 0, 72, true],
      ['frostmint', 3, 87, true], ['frostmint', 1, 76, true], ['frostmint', 3, 89, true], ['frostmint', 2, 81, true], ['frostmint', 3, 85, true], ['frostmint', 1, 74, true],
      [null, 0, 62, true], ['frostmint', 3, 84, true], ['frostmint', 2, 78, true], [null, 0, 60, true], ['frostmint', 3, 86, true], [null, 0, 58, false],
    ];
    layout.forEach(([cropId, daysGrown, moisture, mulched], i) => {
      state.beds[i].cropId = cropId;
      state.beds[i].daysGrown = daysGrown;
      state.beds[i].moisture = moisture;
      state.beds[i].mulched = mulched;
    });
    state.hoverBed = 8;
    const ctr = getBedCenter(canvas, 8);
    state.cursorX = ctr.x;
    state.cursorY = ctr.y;
    showToast(state, 'Winter Day 11 · Frostmint Herbs thriving under Rich Mulch!');
  }
}

function boot() {
  const canvas = document.getElementById('garden-canvas');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') ?? 42) || 42;
  const shot = params.get('shot');

  const state = createInitialState(seed);
  if (shot) {
    applyShowcaseScene(state, canvas, shot);
  } else {
    seedStarterPlot(state);
  }

  bindGardenInputs(canvas, state);
  bindStaticUiEvents(state);
  syncUi(state);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;
    if (state.waterSplashTimer > 0) state.waterSplashTimer = Math.max(0, state.waterSplashTimer - dt);
    if (state.toastTimer > 0 && !shot) {
      state.toastTimer = Math.max(0, state.toastTimer - dt);
      if (state.toastTimer === 0) {
        document.getElementById('toast-banner').classList.add('hidden');
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      pop.y -= 26 * dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    renderGarden(ctx, canvas, state);
    requestAnimationFrame(frame);
  }

  if (shot) {
    state.time = 1.2;
    renderGarden(ctx, canvas, state);
  } else {
    requestAnimationFrame(frame);
  }
}

boot();
