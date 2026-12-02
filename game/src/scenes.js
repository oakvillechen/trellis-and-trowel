// Trellis & Trowel v3 — Deterministic real-gameplay scene driver (?shot=cover|early|summer|autumn).
// Every scene plays the real GardenWorld rules forward day-by-day (planting, 3-season crop rotation,
// watering, composting, mulching, harvesting, visible upgrades, and advancing dawns) so screenshots
// show authentic multi-stage growth progression across Spring, Summer, and Autumn.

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
  if (plot.weed) {
    world.interactPlot(bed, col);
  }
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
function waterDriestBeds(world, limit = 14, targetMoisture = 58) {
  const candidates = [];
  for (let b = 0; b < world.plots.length; b += 1) {
    for (let c = 0; c < world.plots[b].length; c += 1) {
      const plot = world.plots[b][c];
      if (!plot.crop || plot.crop.wilted) continue;
      const spec = CROP_BY_ID[plot.crop.id];
      const need = (spec?.waterNeed ?? 25) + 22;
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

function harvestRipeBeds(world, limit = 6, onlyIds = null, skipCoords = []) {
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

  // ---- Day 1: Early Spring Planting (roots, bamboo snap peas, berries & companion marigolds) ----
  sowPlot(world, 0, 2, 'marigold', { water: true });
  sowPlot(world, 1, 1, 'radish', { water: true });
  sowPlot(world, 1, 4, 'snappea', { water: true, compost: true });
  sowPlot(world, 1, 5, 'radish', { water: false });
  sowPlot(world, 2, 3, 'strawberry', { water: true, mulch: true });
  sowPlot(world, 2, 4, 'marigold', { water: true });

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
  // Keep single-harvest roots on (0,0), (0,3), (0,4), (0,6), (0,7), (1,0), (1,6), (2,0) so Summer rotates cleanly!
  sowPlot(world, 0, 0, 'radish', { water: false });
  sowPlot(world, 0, 3, 'radish', { water: false });
  sowPlot(world, 0, 4, 'carrot', { water: false });
  sowPlot(world, 0, 5, 'snappea', { water: false });
  sowPlot(world, 1, 2, 'snappea', { water: false }); // Rotated Root -> Vine!
  sowPlot(world, 1, 6, 'radish', { water: false });
  sowPlot(world, 2, 1, 'strawberry', { water: false, compost: true });
  sowPlot(world, 2, 5, 'tomato', { water: false });
  sowPlot(world, 2, 6, 'tomato', { water: false });

  // ---- Day 3 (Sunny Spring) ----
  world.advanceToNextDawn();
  harvestRipeBeds(world, 3, ['radish', 'carrot'], [[1, 3], [1, 6]]);
  world.sellAllHarvests();
  sowPlot(world, 0, 6, 'carrot', { water: true });
  sowPlot(world, 1, 0, 'carrot', { water: true });
  sowPlot(world, 1, 1, 'snappea', { water: true }); // Rotated Root -> Vine!
  sowPlot(world, 2, 0, 'radish', { water: true });
  waterDriestBeds(world, 9, 58);

  // ---- Day 4 (Hero Cover Shot: Spring mid-season multi-stage flourish with 22+ lush crops & stocked pouch!) ----
  world.advanceToNextDawn();
  harvestRipeBeds(world, 4, ['radish', 'carrot', 'snappea'], [[1, 3], [1, 6], [2, 2], [2, 3], [2, 4]]);
  sowPlot(world, 0, 0, 'radish', { water: true });
  sowPlot(world, 0, 3, 'radish', { water: true });
  sowPlot(world, 0, 7, 'radish', { water: true });
  sowPlot(world, 1, 7, 'marigold', { water: true });
  sowPlot(world, 2, 7, 'tomato', { water: false });
  waterDriestBeds(world, 4, 54);

  if (shotName === 'cover') {
    // Stock vibrant Spring seed packets in the Seed Pouch while keeping varied harvests in the Basket!
    world.buySeed('radish', 2);
    world.buySeed('carrot', 1);
    if (world.coins < 26) {
      world.sellHarvest('carrot');
    }
    world.buySeed('snappea', 1);
    world.buySeed('marigold', 1);
    if (world.waterCan < 6) world.refillWateringCan();
    settleVisualEffects(world);
    world.selectTool('water');
    // Pose hero gardener pouring bright 7-jet water fan onto Alpine Strawberry (2,3) next to blooming Marigold (2,4)!
    const target = world.getPlotCenter(2, 3);
    world.hoveredPlot = { bed: 2, col: 3 };
    world.selectedPlot = { bed: 2, col: 3 };
    world.timeOfDay = 0.42;
    gardener.poseBesidePlot(target.x, target.y, 'water', true);
    world.plots[2][3].wetFlash = 0.72;
    return 2.4;
  }

  // Finish hydrating remaining Spring beds before advancing to Day 5 Market
  waterDriestBeds(world, 4, 58);

  // ---- Day 5 (Spring Market — fulfill Spring contract, install Brass Rose + Drip Pipes, sow Summer showcase!) ----
  world.advanceToNextDawn();
  harvestRipeBeds(world, 7, ['radish', 'carrot', 'snappea', 'strawberry']);
  if (world.canFulfillContract(world.getActiveContract())) {
    world.fulfillContract(world.getActiveContract().id);
  }
  world.sellAllHarvests();
  world.buyUpgrade('brassRose');
  world.buyUpgrade('dripPipes');

  // Sow signature Summer crops on freshly cleared Spring root plots (earning +20% Rotated Soil!)
  sowPlot(world, 0, 4, 'lavender', { water: true });
  sowPlot(world, 1, 3, 'moonmelon', { water: true, compost: true, mulch: true });
  sowPlot(world, 1, 6, 'lavender', { water: true });
  sowPlot(world, 2, 0, 'moonmelon', { water: true, mulch: true });
  waterDriestBeds(world, 6, 66);

  // ---- Days 6..9 (Summer Golden Bloom — Golden Sunflowers, Trellis Tomatoes, Honey Moonmelons & Lavender!) ----
  for (let d = 6; d <= 9; d += 1) {
    world.advanceToNextDawn();
    clearWiltedBeds(world);
    if (d === 6) {
      harvestRipeBeds(world, 6, ['radish', 'carrot']);
      world.sellAllHarvests();
      world.buyUpgrade('dripPipes');
      world.buyUpgrade('beeHotel');
      // Plant towering Golden Sunflowers across Bed 0 & Moonmelons in Bed 1 (all rotated after Spring roots!)
      sowPlot(world, 0, 0, 'sunflower', { water: true });
      sowPlot(world, 0, 3, 'sunflower', { water: true });
      sowPlot(world, 0, 6, 'sunflower', { water: true });
      sowPlot(world, 0, 7, 'lavender', { water: true });
      sowPlot(world, 1, 0, 'moonmelon', { water: true, mulch: true });
      sowPlot(world, 1, 5, 'moonmelon', { water: true, mulch: true });
      waterDriestBeds(world, 8, 70);
    } else if (d === 7) {
      // Heatwave day: keep every vine, melon, marigold & sunflower hydrated!
      harvestRipeBeds(world, 2, ['strawberry', 'snappea'], [[2, 4], [2, 5], [2, 6], [2, 7]]);
      world.sellAllHarvests();
      world.buyUpgrade('beeHotel');
      waterDriestBeds(world, 16, 80);
    } else if (d === 8) {
      // Day 8 Sunshower Rain — zero watering needed!
      harvestRipeBeds(
        world,
        5,
        ['strawberry', 'marigold', 'snappea', 'tomato'],
        [[2, 4], [2, 5], [2, 6], [2, 7], [1, 0], [1, 3], [1, 5], [2, 0], [0, 0], [0, 3], [0, 6]],
      );
      world.sellHarvest('marigold');
      world.sellHarvest('snappea');
      world.buyUpgrade('beeHotel');
      sowPlot(world, 0, 6, 'sunflower', { water: false });
      sowPlot(world, 1, 0, 'moonmelon', { water: false, mulch: true });
      sowPlot(world, 2, 0, 'moonmelon', { water: false, mulch: true });
    } else if (d === 9) {
      harvestRipeBeds(
        world,
        4,
        ['strawberry', 'marigold', 'snappea', 'tomato'],
        [[2, 4], [2, 5], [2, 6], [2, 7], [1, 0], [1, 3], [1, 5], [2, 0], [0, 0], [0, 3], [0, 6], [0, 4], [0, 7], [1, 6]],
      );
      if (!world.upgrades.beeHotel) {
        world.sellHarvest('strawberry');
        world.sellHarvest('marigold');
        world.buyUpgrade('beeHotel');
      }
      waterDriestBeds(world, 14, 74);
    }
  }

  // Day 10: Solstice Fair! Towering Sunflowers, Honey Moonmelons, Trellis Tomatoes & Lavender at peak bloom!
  world.advanceToNextDawn();
  clearWiltedBeds(world);

  if (shotName === 'summer') {
    harvestRipeBeds(
      world,
      3,
      ['strawberry', 'marigold', 'snappea'],
      [[2, 4], [2, 5], [2, 6], [2, 7], [1, 0], [1, 3], [1, 5], [2, 0], [0, 0], [0, 3], [0, 6], [0, 4], [0, 7], [1, 6]],
    );
    if (!world.upgrades.beeHotel) {
      world.sellHarvest('marigold');
      world.sellHarvest('snappea');
      world.buyUpgrade('beeHotel');
    }
    waterDriestBeds(world, 4, 60);
    // Stock vibrant Summer & upcoming Autumn seed packets so the Seed Pouch looks rich and alive!
    world.buySeed('sunflower', 2);
    world.buySeed('lavender', 2);
    world.buySeed('moonmelon', 2);
    world.buySeed('tomato', 1);
    world.buySeed('pumpkin', 2);
    world.buySeed('frostkale', 2);
    if (world.waterCan < 10) world.refillWateringCan();
    settleVisualEffects(world);
    world.selectTool('water');
    // Hover Honey Moonmelon (1,3) right beneath towering Golden Sunflower (0,3) for glowing Pollinator +25% arc!
    const target = world.getPlotCenter(1, 3);
    world.hoveredPlot = { bed: 1, col: 3 };
    world.selectedPlot = { bed: 1, col: 3 };
    world.timeOfDay = 0.56;
    gardener.poseBesidePlot(target.x, target.y, 'water', true);
    world.plots[1][3].wetFlash = 0.72;
    const gapBed2 = world.getPlotCenter(2, 4);
    const gapBed0 = world.getPlotCenter(0, 1);
    world.popups = [
      { x: gapBed2.x - 4, y: gapBed2.y - 6, text: '★ Trellis Tomatoes →', color: '#b44514', life: 1.4, maxLife: 1.55 },
      { x: gapBed0.x + 12, y: gapBed0.y - 34, text: '← ★ Golden Sunflower', color: '#9c6410', life: 1.35, maxLife: 1.55 },
    ];
    return 4.1;
  }

  // ---- Day 10 Solstice Market -> Days 11..14 Autumn Lantern Pumpkins, Frost Kale & Glass Frost Cloches! ----
  harvestRipeBeds(world, 8, ['moonmelon', 'sunflower', 'carrot']);
  if (world.canFulfillContract(world.getActiveContract())) {
    world.fulfillContract(world.getActiveContract().id);
  }
  world.sellAllHarvests();
  world.buyUpgrade('brassRose');
  world.buyUpgrade('dripPipes');
  world.buyUpgrade('beeHotel');
  world.buyUpgrade('glassCloche');

  // Sow signature Autumn crops on the VISIBLE LEFT HALF (cols 0..3) beside the right-docked Dusk Ledger!
  // 3rd-season real crop rotation: (0,0) Carrot -> Sunflower -> Frost Kale; (0,3) Carrot -> Sunflower -> Frost Kale!
  sowPlot(world, 0, 0, 'frostkale', { water: true });
  sowPlot(world, 0, 3, 'frostkale', { water: true });
  sowPlot(world, 1, 0, 'pumpkin', { water: true, compost: true, mulch: true });
  sowPlot(world, 1, 3, 'pumpkin', { water: true, mulch: true });
  sowPlot(world, 2, 0, 'pumpkin', { water: true, compost: true, mulch: true });
  waterDriestBeds(world, 4, 60);

  for (let d = 11; d <= 14; d += 1) {
    world.advanceToNextDawn();
    clearWiltedBeds(world);
    if (d === 11) {
      harvestRipeBeds(world, 6, ['moonmelon', 'sunflower', 'radish', 'carrot', 'snappea']);
      world.sellAllHarvests();
      world.buyUpgrade('glassCloche');
      sowPlot(world, 0, 6, 'frostkale', { water: true });
      sowPlot(world, 1, 5, 'pumpkin', { water: true, compost: true, mulch: true });
      waterDriestBeds(world, 8, 60);
    } else if (d === 12) {
      // Day 12 Misty Rain soaks every bed!
      harvestRipeBeds(world, 4, ['lavender', 'marigold', 'strawberry', 'snappea']);
      world.buySeed('saffron', 2);
      world.buySeed('frostkale', 2);
      for (const [mb, mc] of [[2, 1], [2, 2], [2, 3]]) {
        const p = world.getPlot(mb, mc);
        if (p && p.crop && !p.mulched && world.energy > 1) {
          if (world.supplies.mulch === 0) world.buySupply('mulch');
          world.selectTool('mulch');
          world.interactPlot(mb, mc);
        }
      }
    } else if (d === 13) {
      harvestRipeBeds(world, 2, ['lavender', 'marigold'], [[1, 0], [1, 3], [2, 0], [1, 5], [0, 0], [0, 3], [0, 6]]);
      waterDriestBeds(world, 10, 60);
    } else if (d === 14) {
      clearWiltedBeds(world);
      harvestRipeBeds(world, 2, ['lavender', 'marigold'], [[1, 0], [1, 3], [2, 0], [1, 5], [0, 0], [0, 3], [0, 6]]);
      waterDriestBeds(world, 6, 58);
    }
  }

  // Autumn Day 14 Frost Watch dusk: glowing Lantern Pumpkins, Frost Kale, & Glass Cloches on left + Dusk Ledger on right!
  world.buySeed('pumpkin', 2);
  world.buySeed('frostkale', 2);
  world.buySeed('saffron', 2);
  settleVisualEffects(world);
  world.selectTool('water');
  const pumpkinFocus = world.getPlotCenter(1, 0);
  world.hoveredPlot = null;
  world.selectedPlot = { bed: 1, col: 0 };
  gardener.poseBesidePlot(pumpkinFocus.x, pumpkinFocus.y, 'water', false);
  world.openDuskLedger();
  return 5.6;
}
