import { CROP_ORDER } from './crops.js';
import { GRID_COLS, GRID_ROWS, TOOLS } from './state.js';
import { getBedCenter, getLayout, hitTestBed } from './renderer.js';
import { advanceDay, applyToolToBed, refillWateringCan } from './simulation.js';
import { syncUi } from './ui.js';

function canvasCoords(canvas, evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * canvas.width,
    y: ((evt.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function insideRect(pt, rect) {
  return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
}

export function bindGardenInputs(canvas, state) {
  canvas.addEventListener('mousemove', (evt) => {
    const pt = canvasCoords(canvas, evt);
    state.cursorX = pt.x;
    state.cursorY = pt.y;
    const layout = getLayout(canvas);
    if (insideRect(pt, layout.wellRect)) {
      state.hoverBed = -2;
      return;
    }
    const bed = hitTestBed(canvas, pt.x, pt.y);
    if (bed >= 0 && bed !== state.hoverBed) {
      state.hoverBed = bed;
      syncUi(state);
    } else if (bed < 0 && state.hoverBed === -2) {
      state.hoverBed = 0;
    }
  });

  canvas.addEventListener('mousedown', (evt) => {
    const pt = canvasCoords(canvas, evt);
    const layout = getLayout(canvas);
    if (insideRect(pt, layout.wellRect)) {
      refillWateringCan(state, layout.wellRect.x + 36, layout.wellRect.y + 40);
      syncUi(state);
      return;
    }
    const bed = hitTestBed(canvas, pt.x, pt.y);
    if (bed >= 0) {
      state.hoverBed = bed;
      applyToolToBed(state, bed, getBedCenter(canvas, bed));
      syncUi(state);
    }
  });

  document.getElementById('btn-end-day').onclick = () => {
    advanceDay(state);
    syncUi(state);
  };

  window.addEventListener('keydown', (evt) => {
    if (evt.key >= '1' && evt.key <= '5') {
      const tool = TOOLS[Number(evt.key) - 1];
      if (tool) {
        state.toolId = tool.id;
        syncUi(state);
      }
      return;
    }
    if (evt.key === 'q' || evt.key === 'Q' || evt.key === 'e' || evt.key === 'E') {
      const idx = CROP_ORDER.indexOf(state.selectedSeed);
      const delta = evt.key.toLowerCase() === 'e' ? 1 : -1;
      state.selectedSeed = CROP_ORDER[(idx + delta + CROP_ORDER.length) % CROP_ORDER.length];
      state.toolId = 'seed';
      syncUi(state);
      return;
    }
    if (evt.key === ' ') {
      evt.preventDefault();
      advanceDay(state);
      syncUi(state);
      return;
    }
    const cur = state.hoverBed >= 0 ? state.hoverBed : 0;
    let r = Math.floor(cur / GRID_COLS);
    let c = cur % GRID_COLS;
    if (evt.key === 'ArrowUp' || evt.key === 'w' || evt.key === 'W') r = Math.max(0, r - 1);
    else if (evt.key === 'ArrowDown' || evt.key === 's' || evt.key === 'S') r = Math.min(GRID_ROWS - 1, r + 1);
    else if (evt.key === 'ArrowLeft' || evt.key === 'a' || evt.key === 'A') c = Math.max(0, c - 1);
    else if (evt.key === 'ArrowRight' || evt.key === 'd' || evt.key === 'D') c = Math.min(GRID_COLS - 1, c + 1);
    else if (evt.key === 'Enter' || evt.key === 'f' || evt.key === 'F') {
      const center = getBedCenter(canvas, cur);
      state.cursorX = center.x;
      state.cursorY = center.y;
      applyToolToBed(state, cur, center);
      syncUi(state);
      return;
    } else {
      return;
    }
    const nextIdx = r * GRID_COLS + c;
    state.hoverBed = nextIdx;
    const center = getBedCenter(canvas, nextIdx);
    state.cursorX = center.x;
    state.cursorY = center.y;
    syncUi(state);
  });
}
