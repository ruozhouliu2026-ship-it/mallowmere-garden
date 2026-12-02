// Mallowmere Garden — shots: the deterministic scenes behind
// ?shot=cover|plant|summer|harvest. Each one builds a real garden through
// the world's own state (the same plots, crops and inventory the game
// plays with), so a screenshot is a frame the game itself can reach —
// the same seed always gives the same frame.
import { plotCentre } from './world.js';

function setPlot(state, index, patch) {
  Object.assign(state.plots[index], {
    tilled: false, watered: false, crop: null, progress: 0,
  }, patch);
}

function stageCover(world) {
  const s = world.state;
  s.day = 6; s.coins = 58; s.earned = 34; s.weather = 'sun';
  s.seeds = { lettuce: 6, sunflower: 3, tomato: 2, pumpkin: 1 };
  s.basket = { lettuce: 2, sunflower: 1, tomato: 0, pumpkin: 0 };
  s.selectedTool = 'water'; s.selectedCrop = 'lettuce';
  s.message = 'Day 6 — Spring. The beds are thriving. Water the thirsty ones!';
  setPlot(s, 0, { tilled: true, watered: true, crop: 'lettuce', progress: 3 });
  setPlot(s, 1, { tilled: true, watered: true, crop: 'lettuce', progress: 2 });
  setPlot(s, 2, { tilled: true, watered: true, crop: 'sunflower', progress: 2 });
  setPlot(s, 3, { tilled: true, watered: true, crop: 'tomato', progress: 2 });
  setPlot(s, 4, { tilled: true, watered: true, crop: 'lettuce', progress: 1 });
  setPlot(s, 5, { tilled: true, watered: true, crop: 'sunflower', progress: 4 });
  setPlot(s, 6, { tilled: true, watered: true, crop: 'tomato', progress: 4 });
  setPlot(s, 7, { tilled: true, watered: false, crop: 'pumpkin', progress: 3 });
  setPlot(s, 8, { tilled: true, watered: true, crop: 'lettuce', progress: 0 });
  setPlot(s, 9, { tilled: true, watered: true, crop: 'sunflower', progress: 1 });
  setPlot(s, 10, { tilled: true, watered: true, crop: 'tomato', progress: 5 });
  setPlot(s, 11, { tilled: true, watered: false, crop: 'pumpkin', progress: 1 });
  setPlot(s, 12, { tilled: true, watered: true });
  setPlot(s, 13, { tilled: true, watered: false });
  setPlot(s, 14, { tilled: true, watered: true, crop: 'lettuce', progress: 2 });
  setPlot(s, 15, { tilled: true, watered: true, crop: 'pumpkin', progress: 7 });
  const c = plotCentre(5);
  s.gardener.x = c.x + 10; s.gardener.y = c.y + 150; s.gardener.facing = 1;
}

function stagePlant(world) {
  const s = world.state;
  s.day = 2; s.coins = 40; s.earned = 0; s.weather = 'sun';
  s.seeds = { lettuce: 3, sunflower: 4, tomato: 2, pumpkin: 1 };
  s.basket = { lettuce: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
  s.selectedTool = 'seeds'; s.selectedCrop = 'sunflower';
  s.message = 'Day 2 — Spring. Sow sunflower seeds in the tilled beds!';
  setPlot(s, 0, { tilled: true, watered: true, crop: 'lettuce', progress: 1 });
  setPlot(s, 1, { tilled: true, watered: false, crop: 'lettuce', progress: 0 });
  setPlot(s, 2, { tilled: true, watered: true });
  setPlot(s, 3, { tilled: true, watered: false });
  const c = plotCentre(2);
  s.gardener.x = c.x; s.gardener.y = c.y + 150; s.gardener.facing = -1;
}

function stageSummer(world) {
  const s = world.state;
  s.day = 14; s.coins = 76; s.earned = 62; s.weather = 'sun';
  s.seeds = { lettuce: 2, sunflower: 5, tomato: 3, pumpkin: 1 };
  s.basket = { lettuce: 0, sunflower: 2, tomato: 1, pumpkin: 0 };
  s.selectedTool = 'water'; s.selectedCrop = 'sunflower';
  s.message = 'Day 14 — Summer. Sunflowers love this heat: water them daily!';
  setPlot(s, 0, { tilled: true, watered: true, crop: 'sunflower', progress: 4 });
  setPlot(s, 1, { tilled: true, watered: true, crop: 'sunflower', progress: 3 });
  setPlot(s, 2, { tilled: true, watered: true, crop: 'sunflower', progress: 4 });
  setPlot(s, 3, { tilled: true, watered: false, crop: 'tomato', progress: 3 });
  setPlot(s, 4, { tilled: true, watered: true, crop: 'lettuce', progress: 3 });
  setPlot(s, 5, { tilled: true, watered: true, crop: 'tomato', progress: 5 });
  setPlot(s, 6, { tilled: true, watered: true, crop: 'sunflower', progress: 2 });
  setPlot(s, 7, { tilled: true, watered: true, crop: 'pumpkin', progress: 5 });
  setPlot(s, 8, { tilled: true, watered: true, crop: 'tomato', progress: 4 });
  setPlot(s, 9, { tilled: true, watered: false, crop: 'sunflower', progress: 1 });
  setPlot(s, 10, { tilled: true, watered: true, crop: 'lettuce', progress: 2 });
  setPlot(s, 11, { tilled: true, watered: true, crop: 'pumpkin', progress: 3 });
  const c = plotCentre(6);
  s.gardener.x = c.x; s.gardener.y = c.y + 150; s.gardener.facing = 1;
}

function stageHarvest(world) {
  const s = world.state;
  s.day = 24; s.coins = 132; s.earned = 148; s.weather = 'sun';
  s.seeds = { lettuce: 1, sunflower: 1, tomato: 0, pumpkin: 2 };
  s.basket = { lettuce: 5, sunflower: 2, tomato: 4, pumpkin: 3 };
  s.selectedTool = 'harvest'; s.selectedCrop = 'pumpkin';
  s.message = 'Day 24 — Autumn. Pumpkins are ripe! Harvest them into the basket.';
  setPlot(s, 0, { tilled: true, watered: true, crop: 'pumpkin', progress: 7 });
  setPlot(s, 1, { tilled: true, watered: true, crop: 'pumpkin', progress: 7 });
  setPlot(s, 2, { tilled: true, watered: true, crop: 'tomato', progress: 5 });
  setPlot(s, 3, { tilled: true, watered: true, crop: 'tomato', progress: 5 });
  setPlot(s, 4, { tilled: true, watered: false, crop: 'pumpkin', progress: 7 });
  setPlot(s, 5, { tilled: true, watered: true, crop: 'sunflower', progress: 4 });
  setPlot(s, 6, { tilled: true, watered: true, crop: 'lettuce', progress: 3 });
  setPlot(s, 7, { tilled: true, watered: true, crop: 'lettuce', progress: 3 });
  setPlot(s, 8, { tilled: true, watered: true, crop: 'pumpkin', progress: 5 });
  setPlot(s, 9, { tilled: true, watered: true, crop: 'tomato', progress: 4 });
  const c = plotCentre(4);
  s.gardener.x = c.x; s.gardener.y = c.y + 150; s.gardener.facing = -1;
}

/** Set `world` to the named scene (cover, plant, summer or harvest) and return the screen to draw. */
export function stageShot(name, world) {
  world.reset();
  if (name === 'plant') stagePlant(world);
  else if (name === 'summer') stageSummer(world);
  else if (name === 'harvest') stageHarvest(world);
  else stageCover(world);
  return 'play';
}
