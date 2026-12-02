import { CROPS, SEASONS } from './crops.js';
import { GRID_COLS, GRID_ROWS, getCropStage, getCurrentWeather } from './state.js';

const SEASON_PALETTES = {
  Spring: { grassA: '#659449', grassB: '#4e7b38', border: '#87b362', skyTint: 'rgba(255,248,204,0.08)' },
  Summer: { grassA: '#7ea242', grassB: '#5e8232', border: '#a3be54', skyTint: 'rgba(255,204,95,0.1)' },
  Autumn: { grassA: '#9b7b3e', grassB: '#74592c', border: '#bf8e49', skyTint: 'rgba(235,132,56,0.1)' },
  Winter: { grassA: '#6d8a7e', grassB: '#516d65', border: '#9fbdb4', skyTint: 'rgba(205,235,255,0.14)' },
};

export function getLayout(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const padLeft = 108;
  const padRight = 24;
  const padTop = 44;
  const padBot = 30;
  const availW = w - padLeft - padRight;
  const availH = h - padTop - padBot;
  const gap = 10;
  const cellW = Math.floor((availW - gap * (GRID_COLS - 1)) / GRID_COLS);
  const cellH = Math.floor((availH - gap * (GRID_ROWS - 1)) / GRID_ROWS);
  const size = Math.min(cellW, cellH);
  const gridW = size * GRID_COLS + gap * (GRID_COLS - 1);
  const gridH = size * GRID_ROWS + gap * (GRID_ROWS - 1);
  const startX = padLeft + Math.floor((availW - gridW) / 2);
  const startY = padTop + Math.floor((availH - gridH) / 2);
  return {
    startX,
    startY,
    size,
    gap,
    wellRect: { x: 18, y: startY + 20, w: 74, h: 90 },
    compostRect: { x: 18, y: startY + 140, w: 74, h: 74 },
  };
}

export function getBedCenter(canvas, idx) {
  const layout = getLayout(canvas);
  const row = Math.floor(idx / GRID_COLS);
  const col = idx % GRID_COLS;
  return {
    x: layout.startX + col * (layout.size + layout.gap) + layout.size / 2,
    y: layout.startY + row * (layout.size + layout.gap) + layout.size / 2,
  };
}

export function hitTestBed(canvas, x, y) {
  const layout = getLayout(canvas);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const bx = layout.startX + c * (layout.size + layout.gap);
      const by = layout.startY + r * (layout.size + layout.gap);
      if (x >= bx && x <= bx + layout.size && y >= by && y <= by + layout.size) {
        return r * GRID_COLS + c;
      }
    }
  }
  return -1;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawStoneWell(ctx, rect, waterRatio, hovered) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + 44;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 28, 32, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone base
  ctx.fillStyle = hovered ? '#a9b3ba' : '#8d98a1';
  ctx.strokeStyle = '#4f5961';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cx - 26, cy + 4, 52, 26, 8);
  ctx.fill();
  ctx.stroke();

  // Water pool inside well
  ctx.fillStyle = '#2d89bd';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 21, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Roof posts & gable
  ctx.strokeStyle = '#653f23';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 2);
  ctx.lineTo(cx - 20, cy - 26);
  ctx.moveTo(cx + 20, cy + 2);
  ctx.lineTo(cx + 20, cy - 26);
  ctx.stroke();

  ctx.fillStyle = '#8b4d2b';
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy - 22);
  ctx.lineTo(cx, cy - 42);
  ctx.lineTo(cx + 30, cy - 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4d2814';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Label
  ctx.fillStyle = '#fff9e8';
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELL (Refill)', cx, rect.y + rect.h - 2);

  if (waterRatio < 0.35) {
    ctx.fillStyle = '#ffdf6e';
    ctx.fillText('Click!', cx, cy - 46);
  }
}

function drawCompostCrate(ctx, rect, mulchCount) {
  const { x, y, w, h } = rect;
  ctx.fillStyle = '#6b4728';
  ctx.strokeStyle = '#402814';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, x + 6, y + 8, w - 12, h - 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#47311a';
  ctx.fillRect(x + 12, y + 14, w - 24, 14);
  ctx.fillStyle = '#7db04a';
  ctx.beginPath();
  ctx.arc(x + 28, y + 18, 5, 0, Math.PI * 2);
  ctx.arc(x + 44, y + 20, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff9e8';
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`MULCH: ${mulchCount}`, x + w / 2, y + h - 2);
}

function drawPlant(ctx, bed, cx, cy, size, time) {
  if (bed.weeds) {
    ctx.strokeStyle = '#4d7a31';
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 6, cy + 14);
      ctx.quadraticCurveTo(cx + i * 11, cy - 2, cx + i * 14, cy - 10);
      ctx.stroke();
    }
    return;
  }

  if (!bed.cropId) return;
  const crop = CROPS[bed.cropId];
  const stage = getCropStage(bed);
  const sway = Math.sin(time * 2.1 + bed.col * 0.9 + bed.row * 0.7) * 2.3;

  if (bed.withered) {
    ctx.strokeStyle = '#735f46';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.quadraticCurveTo(cx + 8, cy + 4, cx + 12, cy + 12);
    ctx.stroke();
    return;
  }

  if (stage === 1) {
    // Seeded mound + tiny cotyledon
    ctx.fillStyle = '#4e351e';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 10, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78bd52';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 9);
    ctx.lineTo(cx + sway * 0.3, cy - 1);
    ctx.stroke();
    ctx.fillStyle = '#89d15e';
    ctx.beginPath();
    ctx.ellipse(cx - 4 + sway * 0.3, cy - 2, 4, 2.2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 4 + sway * 0.3, cy - 2, 4, 2.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (stage === 2) {
    // Leafy sprout
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14);
    ctx.quadraticCurveTo(cx + sway * 0.4, cy + 2, cx + sway * 0.6, cy - 8);
    ctx.stroke();
    ctx.fillStyle = '#6ec254';
    ctx.beginPath();
    ctx.ellipse(cx - 8 + sway * 0.5, cy + 1, 8, 4.2, -0.45, 0, Math.PI * 2);
    ctx.ellipse(cx + 8 + sway * 0.5, cy + 1, 8, 4.2, 0.45, 0, Math.PI * 2);
    ctx.ellipse(cx + sway * 0.6, cy - 9, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (stage === 3) {
    // Mid-growth lush foliage + flower buds
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.quadraticCurveTo(cx + sway * 0.6, cy, cx + sway, cy - 15);
    ctx.stroke();

    ctx.fillStyle = crop.leafColor;
    for (const [ox, oy, rot] of [
      [-12, 4, -0.5],
      [12, 4, 0.5],
      [-9, -6, -0.3],
      [9, -6, 0.3],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox + sway * 0.6, cy + oy, 9, 4.5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx + sway, cy - 15, 4.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Stage 4: Ripe harvestable crop!
  const pulse = 1 + Math.sin(time * 4 + bed.col) * 0.04;
  ctx.save();
  ctx.translate(cx + sway * 0.7, cy);
  ctx.scale(pulse, pulse);

  // Subtle harvest glow
  ctx.fillStyle = 'rgba(255, 240, 145, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.33, 0, Math.PI * 2);
  ctx.fill();

  // Foliage base
  ctx.fillStyle = crop.leafColor;
  ctx.beginPath();
  ctx.ellipse(-13, 6, 11, 5.5, -0.45, 0, Math.PI * 2);
  ctx.ellipse(13, 6, 11, 5.5, 0.45, 0, Math.PI * 2);
  ctx.ellipse(0, -10, 9, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (bed.cropId === 'radish') {
    ctx.fillStyle = '#e54242';
    ctx.beginPath();
    ctx.arc(0, 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9d9d';
    ctx.beginPath();
    ctx.arc(-4, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (bed.cropId === 'dewberry') {
    for (const [bx, by] of [
      [-8, 3],
      [7, 4],
      [0, -4],
      [-5, -9],
      [6, -7],
    ]) {
      ctx.fillStyle = '#386fd6';
      ctx.beginPath();
      ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9ec4ff';
      ctx.beginPath();
      ctx.arc(bx - 1.5, by - 1.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (bed.cropId === 'melon') {
    ctx.fillStyle = '#f2a429';
    ctx.beginPath();
    ctx.ellipse(0, 5, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c97614';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 5, 12, -1.1, 1.1);
    ctx.stroke();
  } else if (bed.cropId === 'moonbell') {
    for (const [fx, fy] of [
      [-7, -5],
      [7, -3],
      [0, -13],
    ]) {
      ctx.fillStyle = '#aa72ef';
      ctx.beginPath();
      ctx.arc(fx, fy, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (bed.cropId === 'squash') {
    ctx.fillStyle = '#e86f1c';
    ctx.beginPath();
    ctx.ellipse(-6, 6, 9, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(6, 6, 9, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 6, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e6f2b';
    ctx.fillRect(-2, -10, 4, 6);
  } else if (bed.cropId === 'frostmint') {
    for (const [mx, my] of [
      [-8, -2],
      [8, -2],
      [0, -11],
      [-5, 6],
      [5, 6],
    ]) {
      ctx.fillStyle = '#6ad4cf';
      ctx.beginPath();
      ctx.ellipse(mx, my, 6, 3.6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ripe sparkle star
  const sp = (Math.sin(time * 5 + bed.row * 2) + 1) * 0.5;
  ctx.fillStyle = `rgba(255, 250, 195, ${0.55 + sp * 0.45})`;
  ctx.beginPath();
  ctx.arc(13, -15, 2.6 + sp * 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWateringCanInHand(ctx, x, y, state) {
  const pouring = state.waterSplashTimer > 0;
  ctx.save();
  ctx.translate(x + 14, y - 10);
  ctx.rotate(pouring ? -0.45 : -0.15);

  const bodyColor = state.canTier >= 2 ? '#e2aa3b' : '#cf7642';
  const rimColor = state.canTier >= 2 ? '#8f6012' : '#7a3b1a';

  // Handle
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(8, -5, 11, -Math.PI * 0.65, Math.PI * 0.65);
  ctx.stroke();

  // Spout
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, 3);
  ctx.lineTo(-24, -9);
  ctx.stroke();

  // Rose nozzle
  ctx.fillStyle = '#f2d388';
  ctx.beginPath();
  ctx.ellipse(-25, -10, 4, 5.5, -0.7, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -12, -10, 24, 22, 5);
  ctx.fill();
  ctx.stroke();

  // Specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-8, -7, 4, 15);

  // Water level badge
  ctx.fillStyle = '#2d89bd';
  ctx.fillRect(-8, 5, 16 * Math.max(0, state.water / state.maxWater), 4);

  if (pouring) {
    ctx.strokeStyle = '#7bd3ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-27 - i * 3, -7 + i * 4);
      ctx.lineTo(-33 - i * 4, 4 + i * 5);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawActiveToolCursor(ctx, state) {
  const { cursorX: x, cursorY: y, toolId } = state;
  if (toolId === 'water') {
    drawWateringCanInHand(ctx, x, y, state);
    return;
  }
  ctx.save();
  ctx.translate(x + 12, y - 10);
  ctx.fillStyle = 'rgba(255, 248, 228, 0.92)';
  ctx.strokeStyle = '#5e3c20';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = '15px "Segoe UI Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const icon = toolId === 'seed' ? '🌱' : toolId === 'harvest' ? '🧺' : toolId === 'mulch' ? '🍂' : '⛏';
  ctx.fillText(icon, 0, 1);
  ctx.restore();
}

export function renderGarden(ctx, canvas, state) {
  const w = canvas.width;
  const h = canvas.height;
  const season = SEASONS[state.seasonIndex];
  const palette = SEASON_PALETTES[season];
  const weather = getCurrentWeather(state);
  const layout = getLayout(canvas);

  // Grassy garden meadow background
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, palette.grassA);
  grad.addColorStop(1, palette.grassB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Wooden garden frame around beds
  const framePad = 14;
  ctx.fillStyle = '#5c3c22';
  drawRoundedRect(
    ctx,
    layout.startX - framePad,
    layout.startY - framePad,
    GRID_COLS * layout.size + (GRID_COLS - 1) * layout.gap + framePad * 2,
    GRID_ROWS * layout.size + (GRID_ROWS - 1) * layout.gap + framePad * 2,
    12,
  );
  ctx.fill();

  drawStoneWell(ctx, layout.wellRect, state.water / state.maxWater, state.hoverBed === -2);
  drawCompostCrate(ctx, layout.compostRect, state.mulch);

  // Draw 6x4 raised beds
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    const bx = layout.startX + bed.col * (layout.size + layout.gap);
    const by = layout.startY + bed.row * (layout.size + layout.gap);
    const s = layout.size;

    // Cedar bed box
    ctx.fillStyle = '#7e522e';
    drawRoundedRect(ctx, bx, by, s, s, 9);
    ctx.fill();

    // Soil color reflects moisture!
    const m = bed.moisture / 100;
    const rSoil = Math.round(132 - m * 54);
    const gSoil = Math.round(92 - m * 40);
    const bSoil = Math.round(56 - m * 25);
    ctx.fillStyle = `rgb(${rSoil}, ${gSoil}, ${bSoil})`;
    drawRoundedRect(ctx, bx + 5, by + 5, s - 10, s - 10, 6);
    ctx.fill();

    // Soil furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1.4;
    for (let f = 1; f <= 3; f++) {
      const fy = by + 6 + ((s - 12) * f) / 4;
      ctx.beginPath();
      ctx.moveTo(bx + 9, fy);
      ctx.lineTo(bx + s - 9, fy);
      ctx.stroke();
    }

    if (bed.mulched) {
      ctx.fillStyle = 'rgba(182, 134, 62, 0.55)';
      ctx.fillRect(bx + 10, by + s - 12, s - 20, 4);
    }

    drawPlant(ctx, bed, bx + s / 2, by + s / 2, s, state.time);

    // Stage/ready mini badge
    if (bed.cropId && !bed.withered) {
      const stage = getCropStage(bed);
      if (stage === 4) {
        ctx.fillStyle = '#ffe56b';
        ctx.strokeStyle = '#70470b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx + s - 12, by + 12, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Hovered bed ring
    if (state.hoverBed === i) {
      ctx.strokeStyle = '#ffefc2';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, bx - 1, by - 1, s + 2, s + 2, 10);
      ctx.stroke();
    }
  }

  // Atmospheric weather motes
  if (weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(195, 232, 255, 0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 28; i++) {
      const rx = ((i * 73 + state.time * 140) % (w + 40)) - 20;
      const ry = ((i * 97 + state.time * 360) % (h + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 16);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = palette.skyTint;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      const fx = ((i * 117 + state.time * 16) % w);
      const fy = ((i * 83 + Math.sin(state.time + i) * 24) % h);
      ctx.fillStyle = season === 'Winter' ? 'rgba(255,255,255,0.55)' : 'rgba(255,244,185,0.45)';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Particles & floating popups
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.min(1, pop.life);
    ctx.fillStyle = '#291a0b';
    ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // Draw active tool (with copper watering can in hand!)
  drawActiveToolCursor(ctx, state);
}
