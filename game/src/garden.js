// Trellis & Trowel v2 — Core gardening simulation:
// Planting, watering (with Brass Rose splash), wild clover composting, flying harvest arcs,
// 4 visible courtyard upgrades, companion bonuses, seasonal contracts, and guided Day 1 onboarding.

import { FIXTURES, GARDEN_UPGRADES, TERRACE_BEDS, WORLD } from './config.js';
import { CROP_BY_ID, CROPS, getGrowthStage, isCropInSeason } from './crops.js';
import {
  getCropMarketPrice,
  getScheduleEntry,
  getSeasonForDay,
  getWeatherForDay,
  SEASON_CONTRACTS,
} from './calendar.js';
import {
  advancePlotOvernight,
  applyCompostToPlot,
  applyMulchToPlot,
  applyWaterToPlot,
  createSoilPlot,
  getNeighborSynergies,
} from './soil.js';
import { evaluateCropRotation } from './rotation.js';

export class GardenWorld {
  constructor() {
    this.reset();
  }

  reset() {
    this.day = 1;
    this.coins = WORLD.startingCoins;
    this.totalEarned = 0;
    this.totalHarvests = 0;
    this.energy = WORLD.dailyEnergy;
    this.maxEnergy = WORLD.dailyEnergy;
    this.waterCan = WORLD.canCapacity;
    this.waterCanMax = WORLD.canCapacity;

    this.upgrades = {
      brassRose: false,
      dripPipes: false,
      beeHotel: false,
      glassCloche: false,
    };

    this.activeTool = 'water';
    this.selectedSeed = 'radish';
    this.hoveredPlot = null;
    this.selectedPlot = { bed: 1, col: 3 };
    this.phase = 'intro'; // 'intro' | 'play' | 'ledger' | 'finale'
    this.endlessMode = false;
    this.timeOfDay = 0.32;
    this.sunriseTimer = 0;
    this.dawnBanner = null;
    this.completedContracts = new Set();

    /** Interactive Day 1 onboarding guide — auto-completes with +20g bonus as new players learn. */
    this.guide = {
      visible: true,
      completed: false,
      steps: {
        sow: false,
        water: false,
        care: false,
        endDay: false,
      },
    };

    this.seeds = {
      radish: 4,
      carrot: 3,
      snappea: 2,
      marigold: 2,
      strawberry: 2,
      tomato: 1,
      sunflower: 0,
      lavender: 0,
      moonmelon: 0,
      pumpkin: 0,
      frostkale: 0,
      saffron: 0,
    };

    this.supplies = {
      compost: 2,
      mulch: 2,
    };

    /** Harvest basket entries keyed by cropId: { standard, silver, gold }. */
    this.harvests = {};
    for (const crop of CROPS) {
      this.harvests[crop.id] = { standard: 0, silver: 0, gold: 0 };
    }

    /** 3 terraced beds x 8 plots = 24 fertile garden beds. */
    this.plots = TERRACE_BEDS.map((bed, bedIndex) =>
      Array.from({ length: bed.cols }, (_, colIndex) => createSoilPlot(bedIndex, colIndex)),
    );

    this.dailyStats = this.freshDailyStats();
    this.lastOvernight = null;
    this.harvestStreak = 0;
    this.events = [];
    this.popups = [];
    this.particles = [];
    this.flyingProduce = [];
    this.ambientMotes = this.createAmbientMotes();
    this.pollinators = this.createPollinators();

    this.seedWelcomeBed();
  }

  freshDailyStats() {
    return {
      planted: 0,
      watered: 0,
      harvested: 0,
      composted: 0,
      mulched: 0,
      weedsPulled: 0,
      coinsEarned: 0,
      coinsSpent: 0,
    };
  }

  /** Tuck welcoming starter sprouts and two wild clover tufts into the courtyard on Day 1. */
  seedWelcomeBed() {
    this.placeCropDirect(0, 1, 'marigold', 1.2, 68, 72, false);
    this.placeCropDirect(1, 2, 'radish', 1.0, 62, 66, false);
    this.placeCropDirect(1, 3, 'carrot', 0.8, 56, 68, false);
    this.placeCropDirect(2, 2, 'strawberry', 0.6, 58, 70, true);
    this.plots[0][5].weed = 'clover';
    this.plots[2][6].weed = 'dandelion';
  }

  placeCropDirect(bedIndex, colIndex, cropId, age, moisture, fertility, mulched = false) {
    const plot = this.plots[bedIndex]?.[colIndex];
    const spec = CROP_BY_ID[cropId];
    if (!plot || !spec) return;
    plot.moisture = moisture;
    plot.fertility = fertility;
    plot.mulched = mulched;
    plot.weed = null;
    plot.wateredToday = moisture >= 55;
    plot.crop = {
      id: cropId,
      age,
      stage: getGrowthStage(cropId, age),
      wilted: false,
      daysDry: 0,
      hadRichSoil: fertility >= 68,
      hadPollinator: false,
      plantedDay: Math.max(1, this.day - Math.floor(age)),
      bounce: 0,
    };
  }

  startPlaying(showGuide = true) {
    this.phase = 'play';
    this.guide.visible = showGuide && !this.guide.completed;
  }

  openIntroGuide() {
    this.phase = 'intro';
  }

  dismissGuideCard() {
    this.guide.visible = false;
  }

  markGuideStep(stepKey) {
    if (this.guide.completed || !Object.hasOwn(this.guide.steps, stepKey)) return;
    if (this.guide.steps[stepKey]) return;
    this.guide.steps[stepKey] = true;
    const allDone = Object.values(this.guide.steps).every(Boolean);
    if (allDone) {
      this.guide.completed = true;
      this.guide.visible = false;
      this.coins += 20;
      this.totalEarned += 20;
      this.addPopup(640, 210, 'Garden Guide Complete! +20g Bonus', '#2f6d2c');
      this.pushEvent('guide');
    }
  }

  createAmbientMotes() {
    const motes = [];
    for (let i = 0; i < 34; i += 1) {
      motes.push({
        x: ((i * 197) % 1180) + 50,
        y: ((i * 131) % 580) + 90,
        size: 1.5 + (i % 3) * 0.9,
        phase: i * 0.7,
        speed: 8 + (i % 5) * 3,
      });
    }
    return motes;
  }

  createPollinators() {
    return [
      { kind: 'butterfly', x: 360, y: 230, vx: 22, vy: 8, phase: 0.4, color: '#f3b233', accent: '#3d2a1c' },
      { kind: 'bee', x: 640, y: 310, vx: -18, vy: 11, phase: 1.7, color: '#f4c842', accent: '#2c241b' },
      { kind: 'butterfly', x: 880, y: 410, vx: -16, vy: -9, phase: 3.1, color: '#b993eb', accent: '#3c2d5c' },
      { kind: 'bee', x: 520, y: 480, vx: 20, vy: -7, phase: 4.5, color: '#f5cb4a', accent: '#2c241b' },
    ];
  }

  get season() {
    return getSeasonForDay(this.day);
  }

  get schedule() {
    return getScheduleEntry(this.day);
  }

  get weather() {
    return getWeatherForDay(this.day);
  }

  get canUpgraded() {
    return this.upgrades.brassRose;
  }

  getPlot(bedIndex, colIndex) {
    return this.plots[bedIndex]?.[colIndex] ?? null;
  }

  getPlotCenter(bedIndex, colIndex) {
    const bed = TERRACE_BEDS[bedIndex];
    if (!bed) return { x: 640, y: 380 };
    const x = bed.x + colIndex * (bed.cellW + bed.gapX) + bed.cellW / 2;
    const y = bed.y + bed.cellH / 2;
    return { x, y };
  }

  getPlotRect(bedIndex, colIndex) {
    const bed = TERRACE_BEDS[bedIndex];
    const x = bed.x + colIndex * (bed.cellW + bed.gapX);
    const y = bed.y;
    return { x, y, w: bed.cellW, h: bed.cellH };
  }

  hitTestPlot(worldX, worldY) {
    for (let b = 0; b < TERRACE_BEDS.length; b += 1) {
      const bed = TERRACE_BEDS[b];
      if (worldY < bed.y - 8 || worldY > bed.y + bed.cellH + 8) continue;
      for (let c = 0; c < bed.cols; c += 1) {
        const px = bed.x + c * (bed.cellW + bed.gapX);
        if (worldX >= px && worldX <= px + bed.cellW) {
          return { bed: b, col: c };
        }
      }
    }
    return null;
  }

  hitTestFixture(worldX, worldY) {
    for (const [id, fixture] of Object.entries(FIXTURES)) {
      const dx = worldX - fixture.x;
      const dy = worldY - fixture.y;
      if (Math.hypot(dx, dy) <= fixture.radius + 8) return id;
    }
    return null;
  }

  /** Friendly hover action label so new players immediately know what clicking does. */
  getHoverActionHint(bedIndex, colIndex) {
    const plot = this.getPlot(bedIndex, colIndex);
    if (!plot) return '';
    if (plot.weed) {
      return plot.weed === 'clover' ? 'Click: Pull Wild Clover (+1 Compost)' : 'Click: Pick Dandelion (+6g)';
    }
    if (plot.crop && !plot.crop.wilted && plot.crop.stage === 4 && this.activeTool !== 'water') {
      return `Click: Harvest ${CROP_BY_ID[plot.crop.id].shortName} ★`;
    }
    if (this.activeTool === 'water') {
      return this.upgrades.brassRose ? 'Click: Pour Water (3-Bed Splash)' : 'Click: Pour Water (+56%)';
    }
    if (this.activeTool === 'harvest') {
      if (plot.crop?.wilted) return 'Click: Clear Wilted Stems';
      if (plot.crop?.stage === 4) return `Click: Harvest ${CROP_BY_ID[plot.crop.id].shortName} ★`;
      return plot.crop ? 'Growing — water & wait for dawn' : 'Empty bed — choose a seed (5–C)';
    }
    if (this.activeTool === 'compost') return 'Click: Enrich Loam (+45% Fertility)';
    if (this.activeTool === 'mulch') return plot.mulched ? 'Already mulched' : 'Click: Lay Straw Mulch';
    if (this.activeTool.startsWith('seed:')) {
      const cropId = this.activeTool.slice(5);
      const spec = CROP_BY_ID[cropId];
      if (plot.crop) return `${CROP_BY_ID[plot.crop.id].shortName} growing here (Right-click: Smart Tend)`;
      const rot = evaluateCropRotation(plot.lastFamily, cropId);
      if (rot.status === 'rotated') return `Click: Sow ${spec.shortName} · Rotated Soil +20%!`;
      if (rot.status === 'repeat') return `Click: Sow ${spec.shortName} (Repeat family)`;
      return `Click: Sow ${spec.shortName} (${spec.daysToMature}d)`;
    }
    return '';
  }

  selectTool(toolId) {
    this.activeTool = toolId;
    if (toolId.startsWith('seed:')) {
      this.selectedSeed = toolId.slice(5);
    }
  }

  refillWateringCan() {
    if (this.waterCan >= this.waterCanMax) {
      this.addPopup(FIXTURES.rainBarrel.x + 12, FIXTURES.rainBarrel.y - 38, 'Can already full', '#4b86b4');
      return false;
    }
    this.waterCan = this.waterCanMax;
    this.markGuideStep('care');
    this.addPopup(FIXTURES.rainBarrel.x + 12, FIXTURES.rainBarrel.y - 42, `Refilled ${this.waterCanMax}/${this.waterCanMax}`, '#2f7eb3');
    this.spawnSplashParticles(FIXTURES.rainBarrel.x, FIXTURES.rainBarrel.y - 10, 14, '#7cc6f2');
    this.pushEvent('refill');
    return true;
  }

  /** Context-smart right-click action: harvest ripe -> pull weed -> water thirsty -> sow selected seed. */
  smartInteractPlot(bedIndex, colIndex) {
    if (this.phase !== 'play') return { ok: false, reason: 'not-playing' };
    const plot = this.getPlot(bedIndex, colIndex);
    if (!plot) return { ok: false, reason: 'invalid' };
    this.selectedPlot = { bed: bedIndex, col: colIndex };
    const center = this.getPlotCenter(bedIndex, colIndex);

    if (plot.weed) return this.pullWeed(plot, center);
    if (plot.crop && !plot.crop.wilted && plot.crop.stage === 4) return this.harvestPlot(plot, center);
    if (plot.crop && plot.crop.wilted) return this.harvestPlot(plot, center);
    if (plot.crop) return this.waterPlot(plot, center);
    if ((this.seeds[this.selectedSeed] ?? 0) > 0) return this.plantPlot(plot, this.selectedSeed, center);
    return this.waterPlot(plot, center);
  }

  /** Perform the active tool's action on a specific garden plot. */
  interactPlot(bedIndex, colIndex) {
    if (this.phase !== 'play') return { ok: false, reason: 'ledger-open' };
    const plot = this.getPlot(bedIndex, colIndex);
    if (!plot) return { ok: false, reason: 'invalid' };
    this.selectedPlot = { bed: bedIndex, col: colIndex };
    const center = this.getPlotCenter(bedIndex, colIndex);

    // Wild clover / dandelion weeds pull cleanly with any click for free compost or coins!
    if (plot.weed) {
      return this.pullWeed(plot, center);
    }

    // Smart convenience: clicking a ripe plant while holding a seed/compost/mulch harvests it directly.
    if (this.activeTool !== 'water' && plot.crop && !plot.crop.wilted && plot.crop.stage === 4) {
      return this.harvestPlot(plot, center);
    }

    if (this.activeTool === 'water') return this.waterPlot(plot, center);
    if (this.activeTool === 'harvest') return this.harvestPlot(plot, center);
    if (this.activeTool === 'compost') return this.compostPlot(plot, center);
    if (this.activeTool === 'mulch') return this.mulchPlot(plot, center);
    if (this.activeTool.startsWith('seed:')) {
      return this.plantPlot(plot, this.activeTool.slice(5), center);
    }
    return { ok: false, reason: 'unknown-tool' };
  }

  pullWeed(plot, center) {
    const kind = plot.weed;
    plot.weed = null;
    this.dailyStats.weedsPulled += 1;
    this.markGuideStep('care');
    this.spawnSoilParticles(center.x, center.y, 14, '#5fa14b');
    if (kind === 'clover') {
      this.supplies.compost += 1;
      this.addPopup(center.x, center.y - 28, 'Clover Pulled! +1 Compost', '#3d7438');
    } else {
      this.coins += 6;
      this.totalEarned += 6;
      this.dailyStats.coinsEarned += 6;
      this.addPopup(center.x, center.y - 28, 'Wild Dandelion! +6g', '#a87414');
    }
    this.pushEvent('weed');
    return { ok: true, action: 'weed', kind };
  }

  waterPlot(plot, center) {
    if (this.waterCan <= 0) {
      this.addPopup(center.x, center.y - 24, 'Can empty! Click Rain Barrel (R)', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'empty-can' };
    }
    if (this.energy <= 0) {
      this.addPopup(center.x, center.y - 24, 'Day complete — click End Day ☾', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-energy' };
    }
    const gained = applyWaterToPlot(plot, 56);
    this.waterCan -= 1;
    this.energy -= 1;
    this.dailyStats.watered += 1;
    this.markGuideStep('water');
    this.advanceClock(0.025);
    if (plot.crop) plot.crop.bounce = 0.8;
    this.spawnSplashParticles(center.x, center.y, 16, '#62b2e8');

    // Brass Rose Nozzle upgrade splashes +24% moisture to left & right neighbor plots!
    let splashed = 0;
    if (this.upgrades.brassRose) {
      for (const dc of [-1, 1]) {
        const side = this.getPlot(plot.bedIndex, plot.colIndex + dc);
        if (side) {
          applyWaterToPlot(side, 24);
          side.wetFlash = 0.5;
          const sc = this.getPlotCenter(plot.bedIndex, plot.colIndex + dc);
          this.spawnSplashParticles(sc.x, sc.y, 6, '#7ec9f5');
          splashed += 1;
        }
      }
    }

    const splashNote = splashed > 0 ? ' +Splash!' : '';
    this.addPopup(center.x, center.y - 30, gained > 0 ? `+${gained}% Water${splashNote}` : `Soaked${splashNote}`, '#2877ad');
    this.pushEvent('water', { x: center.x, y: center.y, bed: plot.bedIndex, col: plot.colIndex });
    return { ok: true, action: 'water', gained };
  }

  plantPlot(plot, cropId, center) {
    const spec = CROP_BY_ID[cropId];
    if (!spec) return { ok: false, reason: 'bad-crop' };
    if (plot.crop) {
      this.addPopup(center.x, center.y - 24, 'Bed already planted', '#8d5b32');
      this.pushEvent('error');
      return { ok: false, reason: 'occupied' };
    }
    if ((this.seeds[cropId] ?? 0) <= 0) {
      this.addPopup(center.x, center.y - 24, `No ${spec.shortName} seeds — open Stall (M)`, '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-seeds' };
    }
    if (this.energy <= 0) {
      this.addPopup(center.x, center.y - 24, 'Day complete — click End Day ☾', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-energy' };
    }
    this.seeds[cropId] -= 1;
    this.energy -= 1;
    this.dailyStats.planted += 1;
    this.markGuideStep('sow');
    this.advanceClock(0.022);
    const synergies = getNeighborSynergies(this.plots, plot.bedIndex, plot.colIndex);
    const rotation = evaluateCropRotation(plot.lastFamily, cropId);
    if (rotation.fertilityDelta !== 0) {
      plot.fertility = Math.max(12, Math.min(100, plot.fertility + rotation.fertilityDelta));
    }
    plot.crop = {
      id: cropId,
      age: 0,
      stage: 0,
      wilted: false,
      daysDry: 0,
      hadRichSoil: plot.fertility >= 68,
      hadPollinator: synergies.hasPollinator || this.upgrades.beeHotel,
      rotatedBonus: rotation.status === 'rotated',
      plantedDay: this.day,
      bounce: 1,
    };
    this.spawnSoilParticles(center.x, center.y + 8, 12, '#6b472d');
    const seasonTag = isCropInSeason(cropId, this.season.id)
      ? rotation.status === 'rotated'
        ? ' · Rotated +20%!'
        : ''
      : ' (Slow out-of-season)';
    this.addPopup(center.x, center.y - 30, `Sowed ${spec.shortName}${seasonTag}`, '#3d7438');
    this.pushEvent('plant', { x: center.x, y: center.y, cropId });
    return { ok: true, action: 'plant', cropId, rotation };
  }

  harvestPlot(plot, center) {
    if (!plot.crop) {
      this.addPopup(center.x, center.y - 24, 'Empty loam — pick a seed (5–C)', '#846d54');
      return { ok: false, reason: 'empty' };
    }
    if (plot.crop.wilted) {
      plot.crop = null;
      this.spawnSoilParticles(center.x, center.y, 10, '#786248');
      this.addPopup(center.x, center.y - 24, 'Cleared wilted stems', '#876342');
      this.pushEvent('clear');
      return { ok: true, action: 'clear' };
    }
    if (plot.crop.stage < 4) {
      const spec = CROP_BY_ID[plot.crop.id];
      const left = Math.max(1, Math.ceil(spec.daysToMature - plot.crop.age));
      this.addPopup(center.x, center.y - 26, `${spec.shortName}: ${left}d left`, '#7a5c3a');
      return { ok: false, reason: 'not-ripe' };
    }
    if (this.energy <= 0) {
      this.addPopup(center.x, center.y - 24, 'Day complete — click End Day ☾', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-energy' };
    }

    const spec = CROP_BY_ID[plot.crop.id];
    const synergies = getNeighborSynergies(this.plots, plot.bedIndex, plot.colIndex);
    const rich = plot.fertility >= 68 || plot.crop.hadRichSoil || plot.crop.rotatedBonus;
    const pollinated = synergies.hasPollinator || plot.crop.hadPollinator || this.upgrades.beeHotel;
    const quality = rich && pollinated ? 'gold' : rich || pollinated ? 'silver' : 'standard';

    this.harvests[spec.id][quality] += 1;
    this.energy -= 1;
    this.totalHarvests += 1;
    this.dailyStats.harvested += 1;
    this.harvestStreak += 1;
    this.advanceClock(0.025);

    plot.lastFamily = spec.family;
    plot.fertility = Math.max(12, plot.fertility - spec.fertilityDraw);

    if (spec.regrowDays > 0) {
      plot.crop.age = Math.max(0, spec.daysToMature - spec.regrowDays);
      plot.crop.stage = 2;
      plot.crop.bounce = 1;
    } else {
      plot.crop = null;
    }

    const starPrefix = quality === 'gold' ? '★ ' : quality === 'silver' ? '✦ ' : '';
    const valuePreview = getCropMarketPrice(spec.id, this.day, quality);
    this.spawnHarvestBurst(center.x, center.y - 8, spec.color, spec.accent);
    this.spawnFlyingProduce(center.x, center.y - 10, spec.id, spec.color, spec.accent);
    this.addPopup(center.x, center.y - 34, `${starPrefix}${spec.shortName} (+${valuePreview}g)`, '#b45a16');
    this.pushEvent('harvest', { x: center.x, y: center.y, cropId: spec.id, quality });
    return { ok: true, action: 'harvest', cropId: spec.id, quality };
  }

  compostPlot(plot, center) {
    if (this.supplies.compost <= 0) {
      this.addPopup(center.x, center.y - 24, 'No compost — buy at Stall (M) or pull clover', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-compost' };
    }
    if (this.energy <= 0) {
      this.addPopup(center.x, center.y - 24, 'Day complete — click End Day ☾', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-energy' };
    }
    const gained = applyCompostToPlot(plot, 45);
    this.supplies.compost -= 1;
    this.energy -= 1;
    this.dailyStats.composted += 1;
    this.markGuideStep('care');
    this.advanceClock(0.02);
    this.spawnSoilParticles(center.x, center.y, 14, '#8c652b');
    this.addPopup(center.x, center.y - 28, `+${gained}% Rich Loam`, '#6d501b');
    this.pushEvent('compost');
    return { ok: true, action: 'compost', gained };
  }

  mulchPlot(plot, center) {
    if (plot.mulched) {
      this.addPopup(center.x, center.y - 24, 'Already mulched', '#8e6d36');
      return { ok: false, reason: 'already-mulched' };
    }
    if (this.supplies.mulch <= 0) {
      this.addPopup(center.x, center.y - 24, 'No mulch — buy at Stall (M)', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-mulch' };
    }
    if (this.energy <= 0) {
      this.addPopup(center.x, center.y - 24, 'Day complete — click End Day ☾', '#b85038');
      this.pushEvent('error');
      return { ok: false, reason: 'no-energy' };
    }
    applyMulchToPlot(plot);
    this.supplies.mulch -= 1;
    this.energy -= 1;
    this.dailyStats.mulched += 1;
    this.markGuideStep('care');
    this.advanceClock(0.02);
    this.spawnSoilParticles(center.x, center.y + 6, 12, '#d1a854');
    this.addPopup(center.x, center.y - 28, 'Straw Mulched (½ drying)', '#9e7420');
    this.pushEvent('mulch');
    return { ok: true, action: 'mulch' };
  }

  buySeed(cropId, quantity = 1) {
    const spec = CROP_BY_ID[cropId];
    if (!spec) return false;
    const cost = spec.seedCost * quantity;
    if (this.coins < cost) return false;
    this.coins -= cost;
    this.dailyStats.coinsSpent += cost;
    this.seeds[cropId] = (this.seeds[cropId] ?? 0) + quantity;
    this.pushEvent('coin');
    return true;
  }

  buyUpgrade(upgradeId) {
    const upg = GARDEN_UPGRADES.find((u) => u.id === upgradeId);
    if (!upg || this.upgrades[upgradeId] || this.coins < upg.cost) return false;
    this.coins -= upg.cost;
    this.dailyStats.coinsSpent += upg.cost;
    this.upgrades[upgradeId] = true;

    if (upgradeId === 'brassRose') {
      this.waterCanMax = WORLD.upgradedCanCapacity;
      this.waterCan = this.waterCanMax;
    } else if (upgradeId === 'beeHotel') {
      this.pollinators.push(
        { kind: 'bee', x: 760, y: 215, vx: 24, vy: 9, phase: 0.9, color: '#ffd347', accent: '#2c241b' },
        { kind: 'bee', x: 420, y: 360, vx: -21, vy: 8, phase: 2.3, color: '#ffd347', accent: '#2c241b' },
      );
    }
    this.pushEvent('upgrade');
    return true;
  }

  buySupply(kind) {
    if (kind === 'canUpgrade' || kind === 'brassRose') {
      return this.buyUpgrade('brassRose');
    }
    const cost = kind === 'compost' ? WORLD.compostCost : WORLD.mulchCost;
    if (this.coins < cost) return false;
    this.coins -= cost;
    this.dailyStats.coinsSpent += cost;
    this.supplies[kind] += 1;
    this.pushEvent('coin');
    return true;
  }

  getHarvestTotal(cropId) {
    const bucket = this.harvests[cropId];
    if (!bucket) return 0;
    return bucket.standard + bucket.silver + bucket.gold;
  }

  getAllHarvestCount() {
    return CROPS.reduce((sum, crop) => sum + this.getHarvestTotal(crop.id), 0);
  }

  sellHarvest(cropId) {
    const bucket = this.harvests[cropId];
    if (!bucket) return 0;
    let earned = 0;
    for (const quality of ['gold', 'silver', 'standard']) {
      const count = bucket[quality];
      if (count > 0) {
        earned += count * getCropMarketPrice(cropId, this.day, quality);
        bucket[quality] = 0;
      }
    }
    if (earned > 0) {
      this.coins += earned;
      this.totalEarned += earned;
      this.dailyStats.coinsEarned += earned;
      this.pushEvent('coin');
    }
    return earned;
  }

  sellAllHarvests() {
    let earned = 0;
    for (const crop of CROPS) {
      earned += this.sellHarvest(crop.id);
    }
    return earned;
  }

  getActiveContract() {
    const seasonId = this.season.id;
    return SEASON_CONTRACTS.find((c) => c.seasonId === seasonId) ?? SEASON_CONTRACTS[0];
  }

  canFulfillContract(contract) {
    if (!contract || this.completedContracts.has(contract.id)) return false;
    return contract.requirements.every((req) => this.getHarvestTotal(req.cropId) >= req.count);
  }

  fulfillContract(contractId) {
    const contract = SEASON_CONTRACTS.find((c) => c.id === contractId);
    if (!this.canFulfillContract(contract)) return 0;
    let marketValue = 0;
    for (const req of contract.requirements) {
      let remaining = req.count;
      const bucket = this.harvests[req.cropId];
      for (const quality of ['standard', 'silver', 'gold']) {
        const take = Math.min(remaining, bucket[quality]);
        if (take > 0) {
          marketValue += take * getCropMarketPrice(req.cropId, this.day, quality);
          bucket[quality] -= take;
          remaining -= take;
        }
      }
    }
    const total = marketValue + contract.bonusCoins;
    this.completedContracts.add(contract.id);
    this.coins += total;
    this.totalEarned += total;
    this.dailyStats.coinsEarned += total;
    this.pushEvent('contract');
    return total;
  }

  /** Summarize projected overnight carryover so the Dusk Ledger informs player choices. */
  previewOvernightCarryover() {
    const tomorrowDay = this.day + 1;
    const tomorrowWeather = getWeatherForDay(tomorrowDay);
    let dampBeds = 0;
    let dryBeds = 0;
    let ripeTomorrow = 0;
    let frostAtRisk = 0;
    let activeCrops = 0;

    for (const row of this.plots) {
      for (const plot of row) {
        if (plot.moisture >= 35 || tomorrowWeather.rainAmount >= 40 || this.upgrades.dripPipes) dampBeds += 1;
        else dryBeds += 1;
        if (plot.crop && !plot.crop.wilted) {
          activeCrops += 1;
          const spec = CROP_BY_ID[plot.crop.id];
          if (tomorrowWeather.frostRisk && !spec.frostHardy && !plot.mulched && !this.upgrades.glassCloche) {
            frostAtRisk += 1;
          } else if (plot.crop.stage < 4 && plot.moisture >= spec.waterNeed) {
            const richBoost = plot.fertility >= 72 ? 0.25 : 0;
            const seasonFactor = spec.seasons.includes(this.season.id) ? 1 : 0.55;
            if (plot.crop.age + seasonFactor + richBoost >= spec.daysToMature) {
              ripeTomorrow += 1;
            }
          }
        }
      }
    }

    return {
      tomorrowDay,
      tomorrowWeather,
      dampBeds,
      dryBeds,
      ripeTomorrow,
      frostAtRisk,
      activeCrops,
    };
  }

  openDuskLedger() {
    this.phase = 'ledger';
    this.timeOfDay = 0.88;
    this.pushEvent('ledger');
  }

  closeDuskLedger() {
    if (this.phase === 'ledger') {
      this.phase = 'play';
    }
  }

  /** Advance to the next morning, resolving overnight soil carryover, growth pops, and sunrise sweep. */
  advanceToNextDawn() {
    if (this.day >= WORLD.maxDays && !this.endlessMode) {
      this.phase = 'finale';
      return { finale: true };
    }
    const nextDay = this.day + 1;
    const nextWeatherEntry = getScheduleEntry(nextDay);
    const currentSeason = this.season;
    let grewCount = 0;
    let maturedCount = 0;
    let wiltedCount = 0;
    let frostedCount = 0;
    let moistureSum = 0;
    let plotCount = 0;
    const growthPops = [];

    for (const row of this.plots) {
      for (const plot of row) {
        const rep = advancePlotOvernight(plot, this.plots, currentSeason, nextWeatherEntry.weather, this.upgrades);
        plot.wetFlash = 0;
        if (rep.grew) {
          grewCount += 1;
          if (plot.crop) plot.crop.bounce = 0.9;
          const pt = this.getPlotCenter(plot.bedIndex, plot.colIndex);
          growthPops.push({
            x: pt.x,
            y: pt.y - 24,
            text: rep.matured ? 'Ripe ★' : '+Grew',
            color: rep.matured ? '#b45a16' : '#357432',
          });
        }
        if (rep.matured) maturedCount += 1;
        if (rep.wilted) wiltedCount += 1;
        if (rep.frosted) frostedCount += 1;
        moistureSum += plot.moisture;
        plotCount += 1;
      }
    }

    // Sprout 1–2 friendly wild clover/dandelion tufts on open resting plots each morning
    const weedSlot = (nextDay * 5) % 8;
    const weedBed = nextDay % 3;
    const openPlot = this.plots[weedBed][weedSlot];
    if (openPlot && !openPlot.crop && !openPlot.weed) {
      openPlot.weed = nextDay % 2 === 0 ? 'clover' : 'dandelion';
    }

    this.day = nextDay;
    this.energy = this.maxEnergy;
    this.timeOfDay = 0.24;
    this.sunriseTimer = 1.4;
    this.phase = 'play';
    this.particles = [];
    this.popups = growthPops.slice(0, 6).map((p) => ({ ...p, life: 1.8, maxLife: 1.8 }));
    this.flyingProduce = [];
    this.harvestStreak = 0;
    this.dailyStats = this.freshDailyStats();
    this.markGuideStep('endDay');

    this.lastOvernight = {
      day: this.day,
      weather: getWeatherForDay(this.day),
      grewCount,
      maturedCount,
      wiltedCount,
      frostedCount,
      avgMoisture: Math.round(moistureSum / Math.max(1, plotCount)),
    };
    this.dawnBanner = {
      title: `${this.season.name} · Day ${this.day}`,
      subtitle: `${this.weather.label} · ${grewCount} grew · ${maturedCount} ripe · Avg moisture ${this.lastOvernight.avgMoisture}%`,
      timer: 4.5,
    };
    this.pushEvent('dawn');
    return this.lastOvernight;
  }

  advanceClock(delta) {
    this.timeOfDay = Math.min(0.86, this.timeOfDay + delta);
  }

  addPopup(x, y, text, color = '#2c3d28') {
    this.popups.push({ x, y, text, color, life: 1.55, maxLife: 1.55 });
  }

  spawnFlyingProduce(sx, sy, cropId, color, accent) {
    this.flyingProduce.push({
      sx,
      sy,
      tx: 980,
      ty: 735,
      cropId,
      color,
      accent,
      t: 0,
      duration: 0.68,
    });
  }

  spawnSplashParticles(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * 0.85 + (i / Math.max(1, count - 1)) * Math.PI * 0.7;
      const speed = 38 + (i % 5) * 18;
      this.particles.push({
        kind: 'drop',
        x: x + ((i % 5) - 2) * 5,
        y: y - 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 22,
        size: 3 + (i % 3),
        color,
        life: 0.65 + (i % 3) * 0.12,
        maxLife: 0.85,
      });
    }
  }

  spawnSoilParticles(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * 0.9 + (i / Math.max(1, count - 1)) * Math.PI * 0.8;
      const speed = 26 + (i % 4) * 14;
      this.particles.push({
        kind: 'clod',
        x: x + ((i % 5) - 2) * 7,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        size: 2.5 + (i % 3),
        color,
        life: 0.55 + (i % 3) * 0.1,
        maxLife: 0.75,
      });
    }
  }

  spawnHarvestBurst(x, y, primary, accent) {
    for (let i = 0; i < 18; i += 1) {
      const angle = (i / 18) * Math.PI * 2;
      const speed = 44 + (i % 4) * 20;
      this.particles.push({
        kind: i % 2 === 0 ? 'petal' : 'sparkle',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 3.5 + (i % 3),
        color: i % 2 === 0 ? primary : accent,
        life: 0.85 + (i % 3) * 0.12,
        maxLife: 1.05,
      });
    }
  }

  pushEvent(type, payload = {}) {
    this.events.push({ type, ...payload });
  }

  consumeEvents() {
    if (this.events.length === 0) return [];
    const list = this.events;
    this.events = [];
    return list;
  }

  step(dt) {
    if (this.sunriseTimer > 0) {
      this.sunriseTimer = Math.max(0, this.sunriseTimer - dt);
    }

    for (const row of this.plots) {
      for (const plot of row) {
        if (plot.wetFlash > 0) plot.wetFlash = Math.max(0, plot.wetFlash - dt * 1.4);
        if (plot.crop && plot.crop.bounce > 0) {
          plot.crop.bounce = Math.max(0, plot.crop.bounce - dt * 2.6);
        }
      }
    }

    for (let i = this.flyingProduce.length - 1; i >= 0; i -= 1) {
      const item = this.flyingProduce[i];
      item.t += dt / item.duration;
      if (item.t >= 1) this.flyingProduce.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const p = this.popups[i];
      p.y -= dt * 24;
      p.life -= dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 125 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (const mote of this.ambientMotes) {
      mote.phase += dt * 1.1;
      mote.x += Math.cos(mote.phase * 0.6) * mote.speed * dt;
      mote.y -= dt * 4.5;
      if (mote.y < 80) mote.y = 660;
      if (mote.x < 40) mote.x = 1230;
      if (mote.x > 1240) mote.x = 50;
    }

    for (const bug of this.pollinators) {
      bug.phase += dt * 7.5;
      bug.x += (bug.vx + Math.sin(bug.phase * 0.35) * 16) * dt;
      bug.y += (bug.vy + Math.cos(bug.phase * 0.5) * 12) * dt;
      if (bug.x < 170 || bug.x > 1110) bug.vx *= -1;
      if (bug.y < 140 || bug.y > 590) bug.vy *= -1;
    }

    if (this.dawnBanner) {
      this.dawnBanner.timer -= dt;
      if (this.dawnBanner.timer <= 0) this.dawnBanner = null;
    }
  }
}
