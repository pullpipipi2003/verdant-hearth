import { CROPS, CROP_ORDER, SEASONS, WEATHER_INFO } from './crops.js';
import { GRID_COLS, TOOLS, getCropStage, getCurrentWeather } from './state.js';
import { buyMulch, buySeed, fulfillOrder, sellAllHarvest, sellCrop, upgradeWateringCan } from './simulation.js';

const SEASON_MOTTOS = {
  Spring: 'Spring Planting & Soil Craft',
  Summer: 'Summer Bloom & Market Fairs',
  Autumn: 'Autumn Heirloom Harvest',
  Winter: 'Winter Frostmint & Mulch Care',
};

export function syncUi(state) {
  const season = SEASONS[state.seasonIndex];
  const weather = getCurrentWeather(state);

  const seasonBadge = document.getElementById('season-badge');
  seasonBadge.textContent = `${season} · Year ${state.year}`;
  seasonBadge.className = `season-pill ${season.toLowerCase()}`;
  document.getElementById('season-motto').textContent = SEASON_MOTTOS[season];

  document.getElementById('day-badge').textContent = `Day ${state.day} / 12`;
  document.getElementById('weather-badge').textContent = `${weather.icon} ${weather.label}`;
  document.getElementById('gold-value').textContent = `${state.gold}g`;
  document.getElementById('can-tier-label').textContent = state.canTier >= 2 ? 'Brass Sprayer' : 'Copper Can';
  document.getElementById('water-value').textContent = `${state.water} / ${state.maxWater}`;
  document.getElementById('btn-mute').textContent = state.soundMuted ? '🔇' : '🔊';

  const calDays = document.getElementById('calendar-days');
  calDays.innerHTML = '';
  for (const cell of state.forecast) {
    const div = document.createElement('div');
    const cls = ['cal-cell'];
    if (cell.day < state.day) cls.push('past');
    if (cell.day === state.day) cls.push('today');
    if (cell.marketFair) cls.push('market-day');
    div.className = cls.join(' ');
    div.title = `Day ${cell.day}: ${WEATHER_INFO[cell.weather].label}${cell.marketFair ? ' (Market Fair +20%)' : ''}`;
    div.innerHTML = `<span>${cell.day}</span><span>${WEATHER_INFO[cell.weather].icon}</span>`;
    calDays.appendChild(div);
  }

  // Seed Satchel
  const seedList = document.getElementById('seed-list');
  seedList.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const inSeason = crop.seasons.includes(season);
    const row = document.createElement('div');
    row.className = `inv-row ${state.selectedSeed === id ? 'selected' : ''} ${inSeason ? '' : 'out-season'}`;
    row.onclick = () => {
      state.selectedSeed = id;
      state.toolId = 'seed';
      syncUi(state);
    };

    row.innerHTML = `
      <div class="swatch-dot" style="background:${crop.color}22">${crop.icon}</div>
      <div class="inv-meta">
        <strong>${crop.name}</strong>
        <span>${crop.growDays}d · ${crop.seasons.join('/')}</span>
      </div>
      <div class="inv-actions">
        <span class="count-pill">×${state.seeds[id] ?? 0}</span>
        <button class="mini-btn" type="button">+${crop.seedCost}g</button>
      </div>
    `;
    const buyBtn = row.querySelector('button');
    buyBtn.disabled = state.gold < crop.seedCost;
    buyBtn.onclick = (e) => {
      e.stopPropagation();
      buySeed(state, id);
      syncUi(state);
    };
    seedList.appendChild(row);
  }

  // Village Market Orders
  const orderList = document.getElementById('order-list');
  orderList.innerHTML = '';
  for (const order of state.orders) {
    const crop = CROPS[order.cropId];
    const have = state.harvest[order.cropId] ?? 0;
    const ready = have >= order.qty;
    const card = document.createElement('div');
    card.className = 'order-card';
    card.innerHTML = `
      <div class="order-top">
        <span>${order.buyer}</span>
        <span class="order-reward">+${order.reward}g</span>
      </div>
      <div class="order-top">
        <span>${crop.icon} ${have}/${order.qty} ${crop.name}</span>
        <button class="mini-btn" type="button">${ready ? 'Deliver' : `D${order.expiresDay}`}</button>
      </div>
    `;
    const btn = card.querySelector('button');
    btn.disabled = !ready;
    btn.onclick = () => {
      fulfillOrder(state, order.id);
      syncUi(state);
    };
    orderList.appendChild(card);
  }

  // Harvest Basket
  const harvestList = document.getElementById('harvest-list');
  harvestList.innerHTML = '';
  let anyHarvest = false;
  for (const id of CROP_ORDER) {
    const qty = state.harvest[id] ?? 0;
    if (qty <= 0) continue;
    anyHarvest = true;
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML = `
      <div class="swatch-dot" style="background:${crop.color}22">${crop.icon}</div>
      <div class="inv-meta">
        <strong>${crop.name}</strong>
        <span>${crop.sellPrice}g each</span>
      </div>
      <div class="inv-actions">
        <span class="count-pill">×${qty}</span>
        <button class="mini-btn" type="button">Sell</button>
      </div>
    `;
    row.querySelector('button').onclick = () => {
      sellCrop(state, id, 1);
      syncUi(state);
    };
    harvestList.appendChild(row);
  }
  if (!anyHarvest) {
    const empty = document.createElement('div');
    empty.className = 'subtitle';
    empty.textContent = 'Harvest ripe crops (Stage 4) to fill your basket.';
    harvestList.appendChild(empty);
  }

  // Bed & Soil Inspector
  const idx = state.hoverBed >= 0 ? state.hoverBed : 0;
  const bed = state.beds[idx];
  const r = Math.floor(idx / GRID_COLS) + 1;
  const c = (idx % GRID_COLS) + 1;
  document.getElementById('bed-coord').textContent = `Bed (${r},${c})`;
  const insp = document.getElementById('bed-inspector');
  let cropLine = 'Empty tilled soil — ready to sow.';
  if (bed.weeds) cropLine = 'Wild weeds — clear with Trowel (5) for +1 Mulch.';
  else if (bed.withered) cropLine = 'Withered plant — clear with Trowel (5).';
  else if (bed.cropId) {
    const crop = CROPS[bed.cropId];
    const stage = getCropStage(bed);
    cropLine = stage >= 4
      ? `${crop.icon} <b>${crop.name}</b> — Ripe for harvest!`
      : `${crop.icon} <b>${crop.name}</b> — Stage ${stage}/4 (${crop.growDays - bed.daysGrown}d left)`;
  }
  insp.innerHTML = `
    <div>${cropLine}</div>
    <div class="meter-row">
      <span>Moisture: ${bed.moisture}% ${bed.wateredToday ? '(Watered)' : ''}</span>
      <div class="meter-bar"><div class="meter-fill-water" style="width:${bed.moisture}%"></div></div>
    </div>
    <div class="meter-row">
      <span>Soil Fertility: ${bed.fertility}% ${bed.mulched ? '(Mulched)' : ''}</span>
      <div class="meter-bar"><div class="meter-fill-fert" style="width:${bed.fertility}%"></div></div>
    </div>
  `;

  // Shed buttons
  const mulchBtn = document.getElementById('btn-buy-compost');
  mulchBtn.textContent = `Buy Mulch (+3, have ${state.mulch}) · 18g`;
  mulchBtn.disabled = state.gold < 18;

  const canBtn = document.getElementById('btn-upgrade-can');
  canBtn.textContent = state.canTier >= 2 ? 'Brass Sprayer Owned (3-Bed)' : 'Upgrade Brass Can · 95g';
  canBtn.disabled = state.canTier >= 2 || state.gold < 95;

  // Tool Hotbar
  const hotbar = document.getElementById('hotbar');
  hotbar.innerHTML = '';
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tool-slot ${state.toolId === tool.id ? 'active' : ''}`;
    btn.innerHTML = `<span class="tool-key">${tool.key}</span><span>${tool.icon} ${tool.name}</span>`;
    btn.onclick = () => {
      state.toolId = tool.id;
      syncUi(state);
    };
    hotbar.appendChild(btn);
  }

  // Toast
  const toastEl = document.getElementById('toast-banner');
  if (state.toastTimer > 0 && state.toast) {
    toastEl.textContent = state.toast;
    toastEl.classList.remove('hidden');
  } else {
    toastEl.classList.add('hidden');
  }
}

export function bindStaticUiEvents(state) {
  document.getElementById('btn-sell-all').onclick = () => {
    sellAllHarvest(state);
    syncUi(state);
  };
  document.getElementById('btn-buy-compost').onclick = () => {
    buyMulch(state);
    syncUi(state);
  };
  document.getElementById('btn-upgrade-can').onclick = () => {
    upgradeWateringCan(state);
    syncUi(state);
  };
  document.getElementById('btn-mute').onclick = () => {
    state.soundMuted = !state.soundMuted;
    syncUi(state);
  };
}
