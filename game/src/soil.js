// Trellis & Trowel — Per-bed soil moisture, fertility, mulch, and overnight carryover simulation.

import { WEATHER_TYPES } from './config.js';
import { CROP_BY_ID } from './crops.js';

export function createSoilPlot(bedIndex, colIndex) {
  const baseFertility = 58 + ((bedIndex * 11 + colIndex * 7) % 18);
  return {
    bedIndex,
    colIndex,
    moisture: 28 + ((bedIndex * 9 + colIndex * 5) % 16),
    fertility: baseFertility,
    mulched: false,
    wateredToday: false,
    wetFlash: 0,
    lastFamily: null,
    weed: null, // null | 'clover' | 'dandelion'
    crop: null,
  };
}

/** Water a single plot, soaking soil and recording dampness for overnight carryover. */
export function applyWaterToPlot(plot, amount = 58) {
  const before = plot.moisture;
  plot.moisture = Math.min(100, Math.round(plot.moisture + amount));
  plot.wateredToday = true;
  plot.wetFlash = 1;
  return plot.moisture - before;
}

/** Amend plot with organic compost; fertility carries across days and boosts harvest quality. */
export function applyCompostToPlot(plot, amount = 44) {
  const before = plot.fertility;
  plot.fertility = Math.min(100, Math.round(plot.fertility + amount));
  return plot.fertility - before;
}

/** Apply straw mulch to halve overnight moisture loss and shield tender crops from frost. */
export function applyMulchToPlot(plot) {
  if (plot.mulched) return false;
  plot.mulched = true;
  return true;
}

/** Inspect orthogonal neighbor plots for companion boosts (Marigold pollinator / Lavender moisture guard). */
export function getNeighborSynergies(plots, bedIndex, colIndex) {
  let hasPollinator = false;
  let hasSoilKeeper = false;
  const offsets = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];
  for (const [dr, dc] of offsets) {
    const r = bedIndex + dr;
    const c = colIndex + dc;
    if (r < 0 || r >= plots.length) continue;
    if (c < 0 || c >= plots[r].length) continue;
    const neighbor = plots[r][c];
    if (!neighbor.crop || neighbor.crop.wilted) continue;
    const spec = CROP_BY_ID[neighbor.crop.id];
    if (!spec) continue;
    const matureEnough = neighbor.crop.age >= Math.max(1, spec.daysToMature - 1);
    if (!matureEnough) continue;
    if (spec.companionTag === 'pollinator') hasPollinator = true;
    if (spec.companionTag === 'soilKeeper') hasSoilKeeper = true;
  }
  return { hasPollinator, hasSoilKeeper };
}

/**
 * Resolve overnight moisture carryover, rainfall recharge, evaporation, fertility drift,
 * and crop growth advancement between dusk and dawn.
 */
export function advancePlotOvernight(plot, plots, season, tomorrowWeatherId, upgrades = {}) {
  const weather = WEATHER_TYPES[tomorrowWeatherId] ?? WEATHER_TYPES.sunny;
  const synergies = getNeighborSynergies(plots, plot.bedIndex, plot.colIndex);

  const report = {
    grew: false,
    matured: false,
    wilted: false,
    frosted: false,
    moistureBefore: plot.moisture,
    moistureAfter: plot.moisture,
    cropId: plot.crop?.id ?? null,
    newStage: plot.crop?.stage ?? 0,
  };

  if (plot.crop && !plot.crop.wilted) {
    const spec = CROP_BY_ID[plot.crop.id];
    const inSeason = spec.seasons.includes(season.id);
    const moistureAdequate = plot.moisture >= spec.waterNeed;
    const frostProtected = plot.mulched || Boolean(upgrades.glassCloche);

    if (weather.frostRisk && !spec.frostHardy && !frostProtected) {
      plot.crop.wilted = true;
      report.frosted = true;
      report.wilted = true;
    } else if (moistureAdequate) {
      const richBoost = plot.fertility >= 72 ? 0.25 : 0;
      const seasonFactor = inSeason ? 1 : 0.55;
      const weatherBonus = inSeason && weather.growthBonus ? weather.growthBonus : 0;
      const prevStage = plot.crop.stage;
      plot.crop.age = Math.min(spec.daysToMature, +(plot.crop.age + seasonFactor + richBoost + weatherBonus).toFixed(2));
      plot.crop.daysDry = 0;
      plot.crop.hadRichSoil = plot.crop.hadRichSoil || plot.fertility >= 68;
      plot.crop.hadPollinator = plot.crop.hadPollinator || synergies.hasPollinator || Boolean(upgrades.beeHotel);
      const nextStage = plot.crop.age >= spec.daysToMature ? 4 : Math.min(3, Math.floor((plot.crop.age / spec.daysToMature) * 4));
      plot.crop.stage = nextStage;
      report.newStage = nextStage;
      if (nextStage > prevStage) report.grew = true;
      if (nextStage === 4 && prevStage < 4) report.matured = true;
    } else {
      plot.crop.daysDry = (plot.crop.daysDry || 0) + 1;
      if (plot.crop.daysDry >= 2) {
        plot.crop.wilted = true;
        report.wilted = true;
      }
    }
  }

  // Water carryover to tomorrow: evaporation is reduced by mulch and neighboring lavender.
  let loss = season.evaporationBase + weather.evaporationDelta;
  if (plot.crop && !plot.crop.wilted) loss += 8;
  if (plot.mulched) loss = Math.round(loss * 0.52);
  if (synergies.hasSoilKeeper) loss = Math.round(loss * 0.78);
  loss = Math.max(4, loss);

  const dripBonus = upgrades.dripPipes ? 18 : 0;
  const nextMoisture = Math.max(0, Math.min(100, Math.round(plot.moisture - loss + weather.rainAmount + dripBonus)));
  plot.moisture = nextMoisture;
  plot.wateredToday = weather.rainAmount >= 40 || Boolean(upgrades.dripPipes);
  report.moistureAfter = nextMoisture;

  // Bare resting plots recover slight natural fertility overnight.
  if (!plot.crop && plot.fertility < 65) {
    plot.fertility = Math.min(65, plot.fertility + 4);
  }
  if (plot.mulched && plot.fertility < 85) {
    plot.fertility = Math.min(85, plot.fertility + 3);
  }

  return report;
}

/** Return visual dryness category for soil rendering and tooltip copy. */
export function describeMoisture(moisture) {
  if (moisture >= 72) return { label: 'Soaked', tone: 'wet' };
  if (moisture >= 42) return { label: 'Damp', tone: 'damp' };
  if (moisture >= 22) return { label: 'Thirsty', tone: 'low' };
  return { label: 'Parched', tone: 'dry' };
}

export function describeFertility(fertility) {
  if (fertility >= 75) return { label: 'Rich Loam', tone: 'rich' };
  if (fertility >= 45) return { label: 'Balanced', tone: 'ok' };
  return { label: 'Depleted', tone: 'low' };
}
