// Mallowmere Garden — render: everything the player sees, painted on one
// canvas with plain shapes (no image files). It also owns hit-testing:
// every button and plot it draws, it remembers as a region for clicks.
import {
  CROPS, CROP_ORDER, FIELD, GOAL_COINS, SEASONS, SEASON_LENGTH, TOOLS,
  TOOL_ORDER, VIEW,
} from './config.js';
import { basketCount, basketValue, cropStage, dayInSeason, isInSeason, plotRect, seasonOf, sellPriceOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HELP = 'help';
export const SCREEN_WIN = 'win';

const PANEL_X = 604;
const PANEL_W = 636;
const BOTTOM_Y = 648;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  let regions = [];
  let frame = 0;

  function reg(kind, id, x, y, w, h) {
    regions.push({ kind, id, x, y, w, h });
  }

  function hitTest(x, y) {
    for (let i = regions.length - 1; i >= 0; i -= 1) {
      const r = regions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: r.kind, id: r.id };
    }
    return null;
  }

  function text(str, x, y, size, color, align = 'left', weight = 'bold') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function button(x, y, w, h, label, active, subtle) {
    ctx.fillStyle = active ? '#2f7d1e' : subtle ? '#ffffff' : '#fff8e6';
    ctx.strokeStyle = active ? '#1d4d12' : '#b89b5e';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 1, 17, active ? '#ffffff' : '#4a3418', 'center');
  }

  function drawSky(state) {
    const season = seasonOf(state.day);
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, season.sky);
    grad.addColorStop(0.55, '#cfeec0');
    grad.addColorStop(1, '#9ed07e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Sun and drifting clouds.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1180, 52, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((frame * 0.25 + i * 430) % 1400) - 80;
      const cy = 40 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 4, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(70,130,200,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i += 1) {
        const rx = (i * 137 + frame * 9) % VIEW.width;
        const ry = (i * 211 + frame * 14) % VIEW.height;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 13);
        ctx.stroke();
      }
    }
  }

  function drawTopBar(state, ui) {
    ctx.fillStyle = 'rgba(255,250,235,0.94)';
    ctx.fillRect(0, 0, VIEW.width, 72);
    ctx.fillStyle = '#2f7d1e';
    ctx.fillRect(0, 72, VIEW.width, 4);
    text('🌷 Mallowmere Garden', 28, 38, 26, '#2f5d1a');
    text(`🪙 ${state.coins}g`, 360, 38, 24, '#7a5a00');
    // Goal progress.
    const gx = 470, gw = 200;
    ctx.fillStyle = '#e8dcc0';
    roundRect(ctx, gx, 24, gw, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#f2b705';
    const filled = Math.min(1, state.earned / GOAL_COINS) * gw;
    if (filled > 0) { roundRect(ctx, gx, 24, filled, 22, 11); ctx.fill(); }
    ctx.strokeStyle = '#b89b5e';
    ctx.lineWidth = 1.5;
    roundRect(ctx, gx, 24, gw, 22, 11);
    ctx.stroke();
    text(`Goal ${state.earned}g / ${GOAL_COINS}g`, gx + gw / 2, 35, 14, '#4a3418', 'center');
    const season = seasonOf(state.day);
    const year = Math.floor((state.day - 1) / (SEASON_LENGTH * 4)) + 1;
    text(`${season.name} · Day ${state.day} · Yr ${year} ${state.weather === 'rain' ? '🌧️' : '☀️'}`, 690, 38, 18, '#33511f');
    reg('endDay', null, 1000, 14, 128, 44);
    button(1000, 14, 128, 44, '🌙 End Day (N)', false);
    reg('sound', null, 1140, 14, 52, 44);
    button(1140, 14, 52, 44, ui.muted ? '🔇' : '🔊', false, true);
    reg('help', null, 1200, 14, 52, 44);
    button(1200, 14, 52, 44, '❓', false, true);
  }

  function drawCrop(x, y, cropId, stage, t) {
    const crop = CROPS[cropId];
    const cx = x + FIELD.plot / 2;
    const base = y + FIELD.plot - 14;
    ctx.strokeStyle = crop.leaf;
    ctx.fillStyle = crop.leaf;
    ctx.lineWidth = 4;
    if (stage === 0) {
      // Freshly sown: a seed mound and two tiny leaves.
      ctx.fillStyle = '#6b4a26';
      ctx.beginPath();
      ctx.ellipse(cx, base, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.ellipse(cx - 4, base - 6, 4, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 4, base - 6, 4, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (stage === 1) {
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.lineTo(cx, base - 22);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx - 8, base - 20, 9, 5, -0.6, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, base - 20, 9, 5, 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (stage === 2) {
      drawGrowing(cx, base, cropId, crop, 0.75);
    } else {
      drawGrowing(cx, base, cropId, crop, 1);
      // Ripe glow.
      const pulse = 0.5 + 0.5 * Math.sin(t / 14);
      ctx.strokeStyle = `rgba(255,215,0,${0.35 + 0.4 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, base - 34, 34, 0, Math.PI * 2);
      ctx.stroke();
      text('✦', cx + 26, base - 62, 20, '#ffbf00', 'center');
    }
  }

  function drawGrowing(cx, base, cropId, crop, scale) {
    ctx.strokeStyle = crop.leaf;
    ctx.fillStyle = crop.leaf;
    ctx.lineWidth = 5;
    if (cropId === 'lettuce') {
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy, r] of [[-12, -10, 13], [12, -10, 13], [0, -20, 16], [-6, -4, 12], [7, -4, 12]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * scale, base + dy * scale, r * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cropId === 'sunflower') {
      const h = 62 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.lineTo(cx, base - h);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx - 12, base - h * 0.55, 12, 6, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 12, base - h * 0.7, 12, 6, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx, base - h - 8, 15 * scale + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(cx, base - h - 8, 8 * scale + 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'tomato') {
      const h = 52 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx - 14, base - h * 0.6, cx - 4, base - h);
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + 14, base - h * 0.6, cx + 6, base - h);
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-10, -26], [10, -34], [0, -48]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * scale, base + dy * scale, 8 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // pumpkin: sprawling leaves and one round fruit
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy] of [[-20, -8], [18, -12], [0, -22]]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx * scale, base + dy * scale, 15 * scale, 9 * scale, dx / 40, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx, base - 12, 17 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c85f0a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, base - 12, 17 * scale, -1.2, 1.2);
      ctx.stroke();
    }
  }

  function drawPlot(state, index, hover) {
    const r = plotRect(index);
    const plot = state.plots[index];
    const isHover = hover === index;
    ctx.fillStyle = plot.tilled ? (plot.watered ? '#5d3d22' : '#9a6b40') : '#79b34a';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = isHover ? '#ffd94d' : 'rgba(60,40,10,0.35)';
    ctx.lineWidth = isHover ? 4 : 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();
    if (!plot.tilled) {
      // Grass tufts and a daisy or two.
      ctx.strokeStyle = '#5d9c35';
      ctx.lineWidth = 2;
      for (const [dx, dy] of [[20, 24], [70, 60], [88, 26], [34, 80]]) {
        ctx.beginPath();
        ctx.moveTo(r.x + dx, r.y + dy);
        ctx.lineTo(r.x + dx - 4, r.y + dy - 10);
        ctx.moveTo(r.x + dx, r.y + dy);
        ctx.lineTo(r.x + dx + 4, r.y + dy - 10);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r.x + 52, r.y + 40, 4, 0, Math.PI * 2);
      ctx.arc(r.x + 92, r.y + 82, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2b705';
      ctx.beginPath();
      ctx.arc(r.x + 52, r.y + 40, 2, 0, Math.PI * 2);
      ctx.arc(r.x + 92, r.y + 82, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Furrows.
      ctx.strokeStyle = 'rgba(60,35,10,0.4)';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
        ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
        ctx.stroke();
      }
      if (plot.watered) {
        ctx.fillStyle = 'rgba(120,190,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(r.x + r.w - 22, r.y + 20, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (plot.crop) {
      const stage = cropStage(plot.crop, plot.progress);
      drawCrop(r.x, r.y, plot.crop, stage, frame);
      // Growth dots: 3 stages, filled as it grows.
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = i < stage ? '#ffd94d' : 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2 - 14 + i * 14, r.y + r.h - 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (stage === 3) text('ripe!', r.x + r.w / 2, r.y + 16, 13, '#fff3c4', 'center');
      else if (!plot.watered) text('thirsty', r.x + r.w / 2, r.y + 16, 12, '#ffe9a8', 'center');
    }
    reg('plot', index, r.x, r.y, r.w, r.h);
  }

  function drawGardener(state) {
    const g = state.gardener;
    const bob = g.walking ? Math.sin(frame / 4) * 2 : 0;
    const x = g.x;
    const y = g.y + bob;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, g.y + 26, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs and overalls.
    ctx.fillStyle = '#3a6fd8';
    ctx.fillRect(x - 11, y + 2, 9, 20);
    ctx.fillRect(x + 2, y + 2, 9, 20);
    ctx.fillStyle = '#e2574c';
    roundRect(ctx, x - 13, y - 14, 26, 18, 6);
    ctx.fill();
    // Head and straw hat.
    ctx.fillStyle = '#f6c89f';
    ctx.beginPath();
    ctx.arc(x, y - 22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(x, y - 28, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 9, y - 38, 18, 9);
    // The tool in hand, on the facing side.
    const hx = x + 16 * g.facing;
    if (state.selectedTool === 'water') {
      ctx.fillStyle = '#3f8fd2';
      roundRect(ctx, hx - 8, y - 10, 18, 13, 4);
      ctx.fill();
      ctx.strokeStyle = '#2c6aa8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx + 8, y - 6);
      ctx.lineTo(hx + 20, y + 2);
      ctx.stroke();
      ctx.fillStyle = '#7cc4f2';
      ctx.beginPath();
      ctx.arc(hx + 21, y + 4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.selectedTool === 'hoe') {
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx - 4, y - 16);
      ctx.lineTo(hx + 10, y + 8);
      ctx.stroke();
      ctx.fillStyle = '#b9c0c7';
      ctx.beginPath();
      ctx.moveTo(hx + 10, y + 8);
      ctx.lineTo(hx + 20, y + 2);
      ctx.lineTo(hx + 16, y + 12);
      ctx.closePath();
      ctx.fill();
    } else if (state.selectedTool === 'seeds') {
      ctx.fillStyle = '#8fd35a';
      ctx.beginPath();
      ctx.arc(hx, y - 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5da83c';
      ctx.beginPath();
      ctx.ellipse(hx - 4, y - 10, 4, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(hx + 4, y - 10, 4, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#c98f4e';
      ctx.beginPath();
      ctx.ellipse(hx, y + 2, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef7d1a';
      ctx.beginPath();
      ctx.arc(hx - 4, y - 2, 5, 0, Math.PI * 2);
      ctx.arc(hx + 5, y - 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCalendar(state) {
    const x = PANEL_X, y = 96, w = PANEL_W, h = 176;
    ctx.fillStyle = 'rgba(255,250,235,0.94)';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = '#b89b5e';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    text('🗓️ Season Calendar', x + 18, y + 24, 20, '#2f5d1a');
    const season = seasonOf(state.day);
    text(`${season.name} · day ${dayInSeason(state.day)} of ${SEASON_LENGTH} · Year ${Math.floor((state.day - 1) / (SEASON_LENGTH * 4)) + 1}`, x + 250, y + 24, 15, '#6b4a26');
    const cellW = 44, cellH = 26, startX = x + 128, startY = y + 46;
    for (let s = 0; s < 4; s += 1) {
      const rowY = startY + s * 28;
      const isCurrent = SEASONS[s].id === season.id;
      text(SEASONS[s].name, x + 18, rowY + 13, 15, isCurrent ? '#2f5d1a' : '#8a7a5e');
      const fav = CROP_ORDER.find((id) => CROPS[id].season === SEASONS[s].id);
      text(fav ? CROPS[fav].emoji : '—', x + 100, rowY + 13, 14, '#b8860b');
      for (let d = 0; d < SEASON_LENGTH; d += 1) {
        const cx = startX + d * (cellW + 4);
        const absDay = s * SEASON_LENGTH + d + 1;
        const relDay = ((state.day - 1) % (SEASON_LENGTH * 4)) + 1;
        const isToday = absDay === relDay;
        const isPast = absDay < relDay;
        ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#d9e8c8' : '#ffffff';
        ctx.strokeStyle = isToday ? '#b8860b' : '#c9b98a';
        ctx.lineWidth = isToday ? 2.5 : 1;
        roundRect(ctx, cx, rowY, cellW, cellH, 6);
        ctx.fill();
        ctx.stroke();
        text(String(d + 1), cx + cellW / 2, rowY + 14, 13, isPast ? '#7a8a6a' : '#4a3418', 'center');
      }
    }
    text('★ = that crop sells for 1.5× in its season. Winter: nothing is in season — plant early!', x + 18, y + h - 10, 12, '#8a7a5e');
  }

  function drawSeedShop(state) {
    const x = PANEL_X, y = 284, w = PANEL_W, h = 168;
    ctx.fillStyle = 'rgba(255,250,235,0.94)';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = '#b89b5e';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    text('🌱 Seed Shop & Inventory', x + 18, y + 24, 20, '#2f5d1a');
    text('click a row to choose · Buy adds a seed', x + 320, y + 24, 13, '#8a7a5e');
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const crop = CROPS[id];
      const rowY = y + 44 + i * 30;
      const selected = state.selectedCrop === id;
      if (selected) {
        ctx.fillStyle = '#e3f2c8';
        roundRect(ctx, x + 10, rowY, w - 20, 28, 8);
        ctx.fill();
      }
      const inSeason = isInSeason(id, state.day);
      text(`${crop.emoji} ${crop.name}`, x + 18, rowY + 14, 16, '#4a3418');
      text(`${crop.growDays}d · sells ${sellPriceOf(id, state.day)}g${inSeason ? ' ★' : ''}`, x + 190, rowY + 14, 13, inSeason ? '#b8860b' : '#6b5a44');
      text(`seeds: ${state.seeds[id]}`, x + 380, rowY + 14, 14, '#2f5d1a');
      reg('seed', id, x + 10, rowY, 430, 28);
      reg('buy', id, x + 520, rowY + 1, 96, 26);
      button(x + 520, rowY + 1, 96, 26, `Buy ${crop.seedCost}g`, false);
    }
  }

  function drawBasket(state) {
    const x = PANEL_X, y = 464, w = PANEL_W, h = 158;
    ctx.fillStyle = 'rgba(255,250,235,0.94)';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = '#b89b5e';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
    text('🧺 Harvest Basket', x + 18, y + 24, 20, '#2f5d1a');
    const total = basketValue(state);
    const count = basketCount(state);
    if (count === 0) {
      text('Empty — harvest a ripe crop (tool 4) to fill it.', x + 18, y + 62, 15, '#8a7a5e');
    } else {
      let bx = x + 18;
      for (const id of CROP_ORDER) {
        if (state.basket[id] === 0) continue;
        text(`${CROPS[id].emoji} ×${state.basket[id]}`, bx, y + 62, 17, '#4a3418');
        bx += 108;
      }
      text(`Worth ${total}g at today's prices`, x + 18, y + 92, 15, '#2f5d1a');
    }
    text(`Harvested all year: ${state.earned}g earned`, x + 18, y + 122, 14, '#6b4a26');
    reg('sell', null, x + w - 190, y + 100, 172, 40);
    button(x + w - 190, y + 100, 172, 40, `💰 Sell all (${total}g)`, count > 0);
  }

  function drawToolBelt(state) {
    text('Tools — click, or press 1–4', 40, BOTTOM_Y + 14, 16, '#2f3d1a');
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      const id = TOOL_ORDER[i];
      const tool = TOOLS[id];
      const bx = 40 + i * 140;
      const by = BOTTOM_Y + 26;
      const active = state.selectedTool === id;
      reg('tool', id, bx, by, 128, 62);
      ctx.fillStyle = active ? '#2f7d1e' : '#fff8e6';
      ctx.strokeStyle = active ? '#1d4d12' : '#b89b5e';
      ctx.lineWidth = 2.5;
      roundRect(ctx, bx, by, 128, 62, 12);
      ctx.fill();
      ctx.stroke();
      text(`${tool.emoji} ${tool.name}`, bx + 64, by + 20, 14, active ? '#ffffff' : '#4a3418', 'center');
      text(`[${tool.key}] ${tool.blurb}`, bx + 64, by + 42, 11, active ? '#d8f2c0' : '#8a7a5e', 'center');
    }
    // Message panel.
    ctx.fillStyle = 'rgba(255,250,235,0.94)';
    roundRect(ctx, 620, BOTTOM_Y + 26, 620, 62, 12);
    ctx.fill();
    ctx.strokeStyle = '#b89b5e';
    ctx.lineWidth = 2;
    roundRect(ctx, 620, BOTTOM_Y + 26, 620, 62, 12);
    ctx.stroke();
    text(`💬 ${state.message}`, 638, BOTTOM_Y + 57, 15, '#4a3418');
  }

  function drawHints() {
    text('Move: WASD / arrows · Use tool: Space or click a plot · Q: next seed · V: sell basket · N: end day · P: pause · H: help', 40, 772, 13, '#2f3d1a');
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 40);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.kind === 'drop' ? 3 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, f.life / 70);
      text(f.text, f.x, f.y, 18, f.color, 'center');
    }
    ctx.globalAlpha = 1;
  }

  function overlay(title, lines, buttonLabel, buttonKind) {
    ctx.fillStyle = 'rgba(20,40,10,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff8e6';
    roundRect(ctx, 290, 170, 700, 420, 18);
    ctx.fill();
    ctx.strokeStyle = '#2f7d1e';
    ctx.lineWidth = 3;
    roundRect(ctx, 290, 170, 700, 420, 18);
    ctx.stroke();
    text(title, 640, 224, 34, '#2f5d1a', 'center');
    lines.forEach((line, i) => {
      text(line, 640, 280 + i * 34, 17, '#4a3418', 'center');
    });
    reg(buttonKind, null, 520, 500, 240, 52);
    button(520, 500, 240, 52, buttonLabel, true);
  }

  function draw(state, screen, ui) {
    frame += 1;
    regions = [];
    drawSky(state);
    // Garden label.
    text('🌻 Your Garden', 40, 100 - 12, 18, '#2f3d1a');
    const hoverPlot = ui.mouse.inside ? plotAt(ui.mouse.x, ui.mouse.y) : -1;
    for (let i = 0; i < 16; i += 1) drawPlot(state, i, hoverPlot);
    drawGardener(state);
    drawTopBar(state, ui);
    drawCalendar(state);
    drawSeedShop(state);
    drawBasket(state);
    drawToolBelt(state);
    drawHints();
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      overlay('🌷 Mallowmere Garden', [
        'Grow a garden through four seasons.',
        'Till beds, sow seeds, water daily, harvest ripe crops,',
        'sell the basket — and earn 150g before winter ends.',
        'In-season crops grow fast and sell for 1.5×.',
        '',
        'Click a plot or press Space to use the tool in hand.',
      ], '▶  Start Gardening', 'start');
    } else if (screen === SCREEN_PAUSED) {
      overlay('⏸ Paused', ['Take a breath. The garden waits.', '', 'Press P or click below to keep gardening.'], '▶  Resume', 'start');
    } else if (screen === SCREEN_HELP) {
      overlay('❓ How to Play', [
        '1 Hoe: till grass into soil.  2 Plant: sow the chosen seed.',
        '3 Watering Can: water soil — crops only grow on watered days.',
        '4 Harvest: pick ripe crops into your basket, then sell it.',
        'Seasons change every 10 days. In-season crops grow twice',
        'as fast and sell for 1.5×. Rain waters every bed for free.',
        'Goal: earn 150g. Good luck, gardener!',
      ], '✕  Close', 'start');
    } else if (screen === SCREEN_WIN) {
      overlay('🏆 Harvest Hero!', [
        `You earned ${state.earned}g — the ${GOAL_COINS}g goal is met!`,
        'Mallowmere blooms because of you.',
        '',
        'Keep gardening as long as you like.',
      ], '▶  Keep Gardening', 'start');
    }
  }

  function plotAt(x, y) {
    for (let i = 0; i < 16; i += 1) {
      const r = plotRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  return { draw, hitTest, plotAt };
}
