// Trellis & Trowel — Deterministic real-gameplay scene driver (?shot=cover|early|summer|autumn).
// Every scene plays the real GardenWorld rules forward day-by-day (planting, watering, composting,
// mulching, harvesting, fulfilling contracts, and advancing dawns) so screenshots show authentic
// growth progression across Spring, Summer, and Autumn.

import { CROP_BY_ID } from './crops.js';

function settleVisualEffects(world) {
  world.particles = [];
  world.popups = [];
  world.flyingProduce = [];
  world.dawnBanner = null;
  for (const row of world.plots) {
    for (const plot of row) {
      plot.wetFlash = 0;
      if (plot.crop) plot.crop.bounce = 0;
    }
  }
}

function sowPlot(world, bed, col, cropId, { water = true, compost = false, mulch = false } = {}) {
  const plot = world.getPlot(bed, col);
  if (!plot || plot.crop) return false;
  if ((world.seeds[cropId] ?? 0) === 0) {
    if (!world.buySeed(cropId, 1)) return false;
  }
  if (compost && plot.fertility < 70 && world.energy >= 2) {
    if (world.supplies.compost === 0) world.buySupply('compost');
    if (world.supplies.compost > 0) {
      world.selectTool('compost');
      world.interactPlot(bed, col);
    }
  }
  if (mulch && !plot.mulched && world.energy >= 2) {
    if (world.supplies.mulch === 0) world.buySupply('mulch');
    if (world.supplies.mulch > 0) {
      world.selectTool('mulch');
      world.interactPlot(bed, col);
    }
  }
  if (world.energy <= 0) return false;
  world.selectTool(`seed:${cropId}`);
  const res = world.interactPlot(bed, col);
  if (res.ok && water && world.energy > 0) {
    if (world.waterCan === 0) world.refillWateringCan();
    world.selectTool('water');
    world.interactPlot(bed, col);
  }
  return res.ok;
}

/** Water the thirstiest planted plots first so no crops wilt in heatwaves. */
function waterDriestBeds(world, limit = 12, targetMoisture = 56) {
  const candidates = [];
  for (let b = 0; b < world.plots.length; b += 1) {
    for (let c = 0; c < world.plots[b].length; c += 1) {
      const plot = world.plots[b][c];
      if (!plot.crop || plot.crop.wilted) continue;
      const spec = CROP_BY_ID[plot.crop.id];
      const need = (spec?.waterNeed ?? 25) + 20;
      if (plot.moisture < Math.max(targetMoisture, need)) {
        candidates.push({ b, c, margin: plot.moisture - (spec?.waterNeed ?? 25) });
      }
    }
  }
  candidates.sort((a, b) => a.margin - b.margin);
  let done = 0;
  for (const item of candidates) {
    if (done >= limit || world.energy <= 0) return;
    if (world.waterCan === 0) world.refillWateringCan();
    world.selectTool('water');
    world.interactPlot(item.b, item.c);
    done += 1;
  }
}

function clearWiltedBeds(world) {
  for (let b = 0; b < world.plots.length; b += 1) {
    for (let c = 0; c < world.plots[b].length; c += 1) {
      const plot = world.plots[b][c];
      if (plot.crop && plot.crop.wilted) {
        world.selectTool('harvest');
        world.interactPlot(b, c);
      }
    }
  }
}

function harvestRipeBeds(world, limit = 4, onlyIds = null, skipCoords = []) {
  let taken = 0;
  for (let b = 0; b < world.plots.length; b += 1) {
    for (let c = 0; c < world.plots[b].length; c += 1) {
      if (taken >= limit || world.energy <= 1) return;
      if (skipCoords.some(([sb, sc]) => sb === b && sc === c)) continue;
      const plot = world.plots[b][c];
      if (!plot.crop || plot.crop.wilted || plot.crop.stage < 4) continue;
      if (onlyIds && !onlyIds.includes(plot.crop.id)) continue;
      world.selectTool('harvest');
      world.interactPlot(b, c);
      taken += 1;
    }
  }
}

/** Play forward from Day 1 using real game actions to stage each authentic showcase frame. */
export function stageGameplayScene(shotName, world, gardener) {
  world.reset();
  world.startPlaying(shotName === 'early');
  gardener.reset();

  // ---- Day 1: Early Spring Planting ----
  sowPlot(world, 0, 2, 'marigold', { water: true });
  sowPlot(world, 1, 1, 'radish', { water: true });
  sowPlot(world, 1, 4, 'carrot', { water: true, compost: true });
  sowPlot(world, 1, 5, 'radish', { water: false });
  sowPlot(world, 2, 3, 'strawberry', { water: true, mulch: true });
  sowPlot(world, 2, 4, 'tomato', { water: true });

  if (shotName === 'early') {
    settleVisualEffects(world);
    world.guide.visible = true;
    world.selectTool('water');
    const target = world.getPlotCenter(1, 5);
    world.hoveredPlot = { bed: 1, col: 5 };
    world.selectedPlot = { bed: 1, col: 5 };
    world.timeOfDay = 0.28;
    gardener.poseBesidePlot(target.x, target.y, 'water', true);
    world.plots[1][5].wetFlash = 0.72;
    return 1.25;
  }

  // ---- Day 2 (Spring Shower — rain refreshes every bed!) ----
  world.advanceToNextDawn();
  harvestRipeBeds(world, 2, ['radish']);
  world.sellAllHarvests();
  world.buySeed('radish', 3);
  world.buySeed('carrot', 2);
  world.buySeed('strawberry', 1);
  world.buySeed('tomato', 1);
  sowPlot(world, 0, 4, 'carrot', { water: false });
  sowPlot(world, 0, 5, 'marigold', { water: false });
  sowPlot(world, 1, 2, 'radish', { water: false });
  sowPlot(world, 1, 6, 'radish', { water: false });
  sowPlot(world, 2, 1, 'strawberry', { water: false, compost: true });
  sowPlot(world, 2, 5, 'tomato', { water: false });
  sowPlot(world, 0, 3, 'radish', { water: false });

  // ---- Day 3 (Sunny Spring) ----
  world.advanceToNextDawn();
  harvestRipeBeds(world, 2, ['radish', 'carrot'], [[1, 2], [1, 6]]);
  world.sellHarvest('radish');
  world.buySeed('radish', 2);
  world.buySeed('carrot', 2);
  sowPlot(world, 0, 6, 'carrot', { water: true });
  sowPlot(world, 1, 0, 'carrot', { water: true });
  sowPlot(world, 2, 6, 'strawberry', { water: true });
  waterDriestBeds(world, 9, 58);

  // ---- Day 4 (Hero Cover Shot: Spring mid-season multi-stage flourish) ----
  world.advanceToNextDawn();
  harvestRipeBeds(world, 2, ['radish', 'carrot'], [[1, 3], [1, 4], [1, 6], [2, 2]]);
  sowPlot(world, 0, 0, 'radish', { water: false });
  sowPlot(world, 0, 7, 'carrot', { water: true });
  sowPlot(world, 1, 7, 'marigold', { water: true });
  sowPlot(world, 2, 0, 'radish', { water: true });
  sowPlot(world, 2, 7, 'tomato', { water: false });
  waterDriestBeds(world, 5, 52);

  if (shotName === 'cover') {
    world.buySeed('radish', 2);
    world.buySeed('carrot', 1);
    if (world.waterCan < 5) world.refillWateringCan();
    settleVisualEffects(world);
    world.selectTool('water');
    const target = world.getPlotCenter(2, 3);
    world.hoveredPlot = { bed: 2, col: 3 };
    world.selectedPlot = { bed: 2, col: 3 };
    world.timeOfDay = 0.42;
    gardener.poseBesidePlot(target.x, target.y, 'water', true);
    world.plots[2][3].wetFlash = 0.72;
    return 2.4;
  }

  // ---- Day 5 (Spring Market — cash in Spring roots, install Brass Rose + Drip Pipes, plant Summer crops!) ----
  world.advanceToNextDawn();
  harvestRipeBeds(world, 8, ['radish', 'carrot', 'strawberry', 'marigold']);
  if (world.canFulfillContract(world.getActiveContract())) {
    world.fulfillContract(world.getActiveContract().id);
  }
  world.sellAllHarvests();
  world.buyUpgrade('brassRose');
  world.buyUpgrade('dripPipes');
  world.buySeed('lavender', 3);
  world.buySeed('moonmelon', 3);
  world.buySeed('tomato', 2);

  // Plant signature Summer crops on open Spring plots (and protect existing Tomatoes!)
  sowPlot(world, 0, 3, 'lavender', { water: true });
  sowPlot(world, 0, 6, 'lavender', { water: true });
  sowPlot(world, 1, 1, 'moonmelon', { water: true, compost: true, mulch: true });
  sowPlot(world, 1, 5, 'moonmelon', { water: true, mulch: true });
  waterDriestBeds(world, 6, 60);

  // ---- Days 6..9 (Summer Golden Bloom — keep vines & melons lush and well-watered!) ----
  for (let d = 6; d <= 9; d += 1) {
    world.advanceToNextDawn();
    clearWiltedBeds(world);
    if (d === 6) {
      harvestRipeBeds(world, 4, ['radish', 'carrot']);
      world.sellAllHarvests();
      world.buySeed('lavender', 2);
      world.buySeed('moonmelon', 1);
      world.buySeed('tomato', 2);
      sowPlot(world, 0, 0, 'lavender', { water: true });
      sowPlot(world, 1, 2, 'tomato', { water: true });
      sowPlot(world, 2, 0, 'moonmelon', { water: true, mulch: true });
      waterDriestBeds(world, 9, 64);
    } else if (d === 7) {
      // Heatwave day: devote nearly full energy to watering every summer vine!
      harvestRipeBeds(world, 2, ['strawberry', 'marigold'], [[2, 4], [2, 5]]);
      waterDriestBeds(world, 13, 72);
    } else if (d === 8) {
      // Day 8 Sunshower Rain! Zero watering needed — harvest berries/marigolds & plant late accents
      harvestRipeBeds(world, 5, ['strawberry', 'marigold', 'radish', 'carrot'], [[2, 4], [2, 5], [1, 1], [1, 5], [2, 0]]);
      world.buySeed('lavender', 2);
      world.buySeed('tomato', 1);
      sowPlot(world, 0, 4, 'lavender', { water: false });
      sowPlot(world, 1, 3, 'tomato', { water: false });
      sowPlot(world, 1, 6, 'strawberry', { water: false });
    } else if (d === 9) {
      // Harvest a varied Summer basket while keeping signature Ripe Tomatoes, Moonmelons & Lavender shining!
      harvestRipeBeds(world, 3, ['tomato', 'strawberry', 'marigold'], [[2, 4], [2, 5], [1, 1], [1, 5], [2, 0], [0, 3], [0, 6]]);
      waterDriestBeds(world, 11, 66);
    }
  }

  // Day 10: Solstice Fair! Every Summer vine, Honey Moonmelon, Trellis Tomato & Lavender hits peak bloom!
  world.advanceToNextDawn();
  clearWiltedBeds(world);

  if (shotName === 'summer') {
    harvestRipeBeds(world, 2, ['strawberry', 'marigold'], [[2, 4], [2, 7], [1, 1], [1, 2], [1, 5], [2, 0], [0, 3], [0, 4]]);
    world.sellHarvest('radish');
    world.sellHarvest('carrot');
    world.buyUpgrade('beeHotel');
    waterDriestBeds(world, 4, 58);
    if (world.waterCan < 9) world.refillWateringCan();
    settleVisualEffects(world);
    world.selectTool('water');
    const target = world.getPlotCenter(2, 4);
    world.hoveredPlot = { bed: 2, col: 4 };
    world.selectedPlot = { bed: 2, col: 4 };
    world.timeOfDay = 0.56;
    gardener.poseBesidePlot(target.x, target.y, 'water', true);
    world.plots[2][4].wetFlash = 0.72;
    const melonSpot = world.getPlotCenter(1, 1);
    world.popups = [
      { x: target.x + 108, y: target.y - 26, text: '★ Trellis Tomato · Ripe!', color: '#b44514', life: 1.4, maxLife: 1.55 },
      { x: melonSpot.x - 16, y: melonSpot.y - 44, text: '★ Honey Moonmelon', color: '#8f6210', life: 1.35, maxLife: 1.55 },
    ];
    return 4.1;
  }

  // ---- Day 10 Solstice Market -> Days 11..14 Autumn Lantern Pumpkins & Glass Frost Cloches! ----
  harvestRipeBeds(world, 8, ['moonmelon', 'tomato', 'lavender', 'strawberry']);
  if (world.canFulfillContract(world.getActiveContract())) {
    world.fulfillContract(world.getActiveContract().id);
  }
  world.sellAllHarvests();
  world.buyUpgrade('beeHotel');
  world.buyUpgrade('dripPipes');
  world.buyUpgrade('glassCloche');
  world.buySeed('pumpkin', 4);
  world.buySeed('carrot', 3);
  world.buySeed('radish', 2);
  world.buySupply('compost');
  world.buySupply('compost');
  // Sow Lantern Pumpkins on the freshly opened LEFT half beds (1,1; 1,5; 2,0)!
  sowPlot(world, 1, 1, 'pumpkin', { water: true, compost: true, mulch: true });
  sowPlot(world, 2, 0, 'pumpkin', { water: true, compost: true, mulch: true });
  sowPlot(world, 1, 5, 'pumpkin', { water: true, mulch: true });
  waterDriestBeds(world, 5, 58);

  for (let d = 11; d <= 14; d += 1) {
    world.advanceToNextDawn();
    clearWiltedBeds(world);
    if (d === 11) {
      harvestRipeBeds(world, 4, ['moonmelon', 'radish', 'carrot', 'lavender']);
      world.buySeed('pumpkin', 3);
      sowPlot(world, 1, 0, 'pumpkin', { water: true, compost: true, mulch: true });
      sowPlot(world, 2, 0, 'pumpkin', { water: true, compost: true, mulch: true });
      sowPlot(world, 0, 2, 'carrot', { water: true });
      sowPlot(world, 2, 1, 'pumpkin', { water: true, compost: true, mulch: true });
      waterDriestBeds(world, 8, 58);
    } else if (d === 12) {
      // Day 12 Misty Rain soaks every bed!
      harvestRipeBeds(world, 4, ['lavender', 'marigold', 'strawberry', 'carrot']);
      world.buySeed('pumpkin', 2);
      world.buySeed('carrot', 2);
      world.buySeed('lavender', 2);
      sowPlot(world, 0, 7, 'radish', { water: false });
      sowPlot(world, 1, 4, 'carrot', { water: false });
      for (const [mb, mc] of [[2, 2], [2, 3], [2, 4]]) {
        const p = world.getPlot(mb, mc);
        if (p && p.crop && !p.mulched && world.energy > 1) {
          if (world.supplies.mulch === 0) world.buySupply('mulch');
          world.selectTool('mulch');
          world.interactPlot(mb, mc);
        }
      }
    } else if (d === 13) {
      harvestRipeBeds(world, 2, ['lavender', 'marigold'], [[1, 0], [1, 1], [2, 0], [2, 1], [1, 5]]);
      waterDriestBeds(world, 10, 58);
    } else if (d === 14) {
      clearWiltedBeds(world);
      harvestRipeBeds(world, 2, ['lavender', 'radish'], [[1, 0], [1, 1], [2, 0], [2, 1], [1, 5]]);
      waterDriestBeds(world, 6, 56);
    }
  }

  // Autumn Day 14 dusk: huge glowing ripe Lantern Pumpkins & Lavender on visible left beds + Dusk Ledger on right!
  settleVisualEffects(world);
  const pumpkinFocus = world.getPlotCenter(1, 1);
  world.hoveredPlot = null;
  world.selectedPlot = { bed: 1, col: 1 };
  gardener.poseBesidePlot(pumpkinFocus.x, pumpkinFocus.y, 'water', false);
  world.openDuskLedger();
  return 5.6;
}
