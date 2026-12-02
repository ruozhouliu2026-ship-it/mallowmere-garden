// Mallowmere Garden — world: the garden's state and every rule.
// Plots, seeds, water, growth, days, seasons, the shop and the goal live
// here; the renderer only paints this state and input only calls these
// methods, so a rule can be tested without a browser.
import {
  CROPS, CROP_ORDER, FIELD, GOAL_COINS, OUT_OF_SEASON_SLOW, RAIN_CHANCE,
  SEASONS, SEASON_BONUS, SEASON_LENGTH, START_COINS, START_SEEDS, YEAR_DAYS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_DIG = 1;
export const EVENT_PLANT = 2;
export const EVENT_WATER = 4;
export const EVENT_HARVEST = 8;
export const EVENT_COIN = 16;
export const EVENT_ERROR = 32;
export const EVENT_NEW_DAY = 64;
export const EVENT_GOAL = 128;

export const PLOT_COUNT = FIELD.beds * FIELD.plotsPerBed;

export function seasonOf(day) {
  return SEASONS[Math.floor(((day - 1) % YEAR_DAYS) / SEASON_LENGTH)];
}
export function dayInSeason(day) {
  return ((day - 1) % SEASON_LENGTH) + 1;
}
export function cropStage(cropId, progress) {
  const crop = CROPS[cropId];
  return Math.min(3, Math.floor((progress * 3) / crop.growDays));
}
export function isInSeason(cropId, day) {
  return CROPS[cropId].season === seasonOf(day).id;
}
export function sellPriceOf(cropId, day) {
  const crop = CROPS[cropId];
  return isInSeason(cropId, day) ? Math.round(crop.sellPrice * SEASON_BONUS) : crop.sellPrice;
}
export function plotRect(index) {
  const bed = Math.floor(index / FIELD.plotsPerBed);
  const col = index % FIELD.plotsPerBed;
  const x = FIELD.originX + col * (FIELD.plot + FIELD.gapX);
  const y = FIELD.originY + bed * (FIELD.plot + FIELD.gapY);
  return { x, y, w: FIELD.plot, h: FIELD.plot };
}
export function plotCentre(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function basketCount(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.basket[id], 0);
}

export function basketValue(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.basket[id] * sellPriceOf(id, state.day), 0);
}

export function createWorld(random) {
  const state = freshState();
  const world = {
    state, reset, usePlot, buySeed, sellHarvest, endDay, goalReached,
    basketCount: () => basketCount(state),
    basketValue: () => basketValue(state),
  };

  function freshState() {
    return {
      day: 1,
      coins: START_COINS,
      earned: 0,
      seeds: { ...START_SEEDS },
      basket: { lettuce: 0, sunflower: 0, tomato: 0, pumpkin: 0 },
      selectedTool: 'water',
      selectedCrop: 'lettuce',
      plots: Array.from({ length: PLOT_COUNT }, () => ({
        tilled: false, watered: false, crop: null, progress: 0,
      })),
      gardener: { x: FIELD.originX + 40, y: FIELD.originY + FIELD.plot + 90, tx: 0, ty: 0, facing: 1, walking: false },
      weather: 'sun',
      message: 'Welcome to Mallowmere! Till a bed, sow a seed, water it daily.',
      toast: 0,
      particles: [],
      floats: [],
      won: false,
      daysPlayed: 0,
    };
  }

  function reset() {
    const keep = state;
    const next = freshState();
    // Keep the gardener object identity the renderer holds.
    Object.assign(keep, next);
    keep.gardener = next.gardener;
  }

  function say(message) {
    state.message = message;
    state.toast = 240; // frames the hint stays bright
  }

  function puff(x, y, kind, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: (random.next() - 0.5) * 2.4,
        vy: -random.next() * 2.2 - 0.4,
        life: 30 + random.int(0, 20),
        kind, color,
      });
    }
  }

  function floatText(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 70 });
  }

  /** Use the selected tool on a plot. Returns an event bitmask. */
  function usePlot(index, tool) {
    const plot = state.plots[index];
    const centre = plotCentre(index);
    state.gardener.tx = centre.x;
    state.gardener.ty = plotRect(index).y + FIELD.plot + 26;
    if (tool === 'hoe') {
      if (plot.tilled) { say('Already tilled — sow a seed here.'); return EVENT_ERROR; }
      plot.tilled = true;
      puff(centre.x, centre.y + 20, 'soil', '#8a5a33', 8);
      say('Tilled! Now sow a seed (tool 2).');
      return EVENT_DIG;
    }
    if (tool === 'seeds') {
      if (!plot.tilled) { say('Till the grass first with the hoe (tool 1).'); return EVENT_ERROR; }
      if (plot.crop) { say('Something is already growing here.'); return EVENT_ERROR; }
      const crop = CROPS[state.selectedCrop];
      if (state.seeds[crop.id] <= 0) {
        say(`No ${crop.name} seeds left — buy more in the Seed Shop.`);
        return EVENT_ERROR;
      }
      state.seeds[crop.id] -= 1;
      plot.crop = crop.id;
      plot.progress = 0;
      puff(centre.x, centre.y, 'sprout', crop.leaf, 6);
      say(`${crop.name} sown. Water it every day to grow.`);
      return EVENT_PLANT;
    }
    if (tool === 'water') {
      if (!plot.tilled) { say('Till the grass first with the hoe (tool 1).'); return EVENT_ERROR; }
      if (plot.watered) { say('This soil is already wet.'); return EVENT_ERROR; }
      plot.watered = true;
      puff(centre.x, centre.y - 10, 'drop', '#4aa8e0', 12);
      say(plot.crop ? `Watered the ${CROPS[plot.crop].name}.` : 'Soil watered — ready for seed.');
      return EVENT_WATER;
    }
    // harvest
    if (!plot.crop) { say('Nothing grows here yet.'); return EVENT_ERROR; }
    if (cropStage(plot.crop, plot.progress) < 3) {
      say(`${CROPS[plot.crop].name} is not ripe yet — keep watering.`);
      return EVENT_ERROR;
    }
    const crop = CROPS[plot.crop];
    state.basket[crop.id] += 1;
    plot.crop = null;
    plot.progress = 0;
    plot.watered = false;
    puff(centre.x, centre.y, 'leaf', crop.leaf, 10);
    floatText(centre.x, centre.y - 30, `+1 ${crop.name}`, '#2f7d1e');
    say(`${crop.name} harvested! Sell the basket for coins.`);
    return EVENT_HARVEST;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.seedCost) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seedCost}g). Sell a harvest!`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    say(`Bought 1 ${crop.name} seed for ${crop.seedCost}g.`);
    return EVENT_COIN;
  }

  function sellHarvest() {
    const count = basketCount(state);
    if (count === 0) {
      say('Your basket is empty — harvest a ripe crop first.');
      return EVENT_ERROR;
    }
    const value = basketValue(state);
    state.coins += value;
    state.earned += value;
    for (const id of CROP_ORDER) state.basket[id] = 0;
    floatText(1080, 300, `+${value}g`, '#b8860b');
    say(`Sold ${count} crops for ${value}g! Earned ${state.earned}g of ${GOAL_COINS}g.`);
    if (state.earned >= GOAL_COINS && !state.won) {
      state.won = true;
      return EVENT_COIN | EVENT_GOAL;
    }
    return EVENT_COIN;
  }

  /** End the day: watered crops grow, soil dries, a new day (maybe rainy) dawns. */
  function endDay() {
    for (const plot of state.plots) {
      if (plot.crop && plot.watered) {
        plot.progress += isInSeason(plot.crop, state.day) ? 1 : 1 / OUT_OF_SEASON_SLOW;
      }
      plot.watered = false;
    }
    state.day += 1;
    state.daysPlayed += 1;
    state.weather = random.chance(RAIN_CHANCE) ? 'rain' : 'sun';
    if (state.weather === 'rain') {
      for (const plot of state.plots) if (plot.tilled) plot.watered = true;
      say(`Day ${state.day} — rain! Every bed is watered for free.`);
    } else {
      const season = seasonOf(state.day);
      say(`Day ${state.day} — ${season.name}, day ${dayInSeason(state.day)} of ${SEASON_LENGTH}. Water your crops!`);
    }
    return EVENT_NEW_DAY;
  }

  function goalReached() {
    return state.earned >= GOAL_COINS;
  }

  return world;
}
