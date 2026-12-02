// Trellis & Trowel v2 — Main application entry, animation loop, audio sync, and module wiring.

import { GardenWorld } from './garden.js';
import { Gardener } from './gardener.js';
import { GardenRenderer } from './renderer.js';
import { GardenHud } from './hud.js';
import { GardenAudio } from './audio.js';
import { GardenInput } from './input.js';
import { stageGameplayScene } from './scenes.js';

const canvas = document.getElementById('garden-canvas');
const world = new GardenWorld();
const gardener = new Gardener();
const renderer = new GardenRenderer(canvas);
const audio = new GardenAudio();

function syncAudioMood() {
  audio.syncEnvironment(world.season.id, world.weather.id, world.phase === 'ledger' || world.timeOfDay > 0.72);
}

function flushAudio() {
  for (const ev of world.consumeEvents()) {
    audio.play(ev.type);
  }
  syncAudioMood();
}

const hud = new GardenHud({
  onStartFromIntro({ withMusic }) {
    if (!withMusic && !audio.musicMuted) {
      audio.toggleMusic();
    }
    audio.unlock(world.season.id, world.weather.id);
    world.startPlaying(true);
    syncAudioMood();
    hud.sync(world);
    hud.announce('Started tending Spring Day 1');
  },
  onOpenGuide() {
    world.openIntroGuide();
    hud.sync(world);
  },
  onDismissGuide() {
    world.dismissGuideCard();
    hud.sync(world);
  },
  onSelectTool(toolId) {
    audio.unlock(world.season.id, world.weather.id);
    world.selectTool(toolId);
    hud.sync(world);
    hud.announce(`Selected ${toolId.replace('seed:', '')}`);
  },
  onOpenLedger() {
    audio.unlock(world.season.id, world.weather.id);
    world.openDuskLedger();
    flushAudio();
    hud.sync(world);
  },
  onCloseLedger() {
    world.closeDuskLedger();
    syncAudioMood();
    hud.sync(world);
  },
  onAdvanceDawn() {
    const res = world.advanceToNextDawn();
    flushAudio();
    hud.sync(world);
    if (res?.finale) {
      hud.announce('Completed 20-day 4-season harvest');
    } else {
      hud.announce(`Dawn of ${world.season.name} Day ${world.day}`);
    }
  },
  onBuySeed(cropId) {
    if (world.buySeed(cropId, 1)) {
      flushAudio();
      hud.sync(world);
    }
  },
  onBuySupply(kind) {
    if (world.buySupply(kind)) {
      flushAudio();
      hud.sync(world);
    }
  },
  onBuyUpgrade(upgradeId) {
    if (world.buyUpgrade(upgradeId)) {
      flushAudio();
      hud.sync(world);
      hud.announce(`Unlocked courtyard upgrade ${upgradeId}`);
    }
  },
  onSellCrop(cropId) {
    const earned = world.sellHarvest(cropId);
    if (earned > 0) {
      flushAudio();
      hud.sync(world);
      hud.announce(`Sold harvest for ${earned} coins`);
    }
  },
  onSellAll() {
    const earned = world.sellAllHarvests();
    if (earned > 0) {
      flushAudio();
      hud.sync(world);
      hud.announce(`Sold basket for ${earned} coins`);
    }
  },
  onFulfillContract() {
    const active = world.getActiveContract();
    const earned = world.fulfillContract(active.id);
    if (earned > 0) {
      flushAudio();
      hud.sync(world);
      hud.announce(`Delivered ${active.title} for ${earned} coins`);
    }
  },
  onToggleMusic() {
    audio.unlock(world.season.id, world.weather.id);
    return audio.toggleMusic();
  },
  onToggleMute() {
    audio.unlock(world.season.id, world.weather.id);
    return audio.toggleMute();
  },
  onContinueEndless() {
    world.endlessMode = true;
    world.phase = 'play';
    syncAudioMood();
    hud.sync(world);
  },
  onRestart() {
    world.reset();
    world.startPlaying(false);
    gardener.reset();
    syncAudioMood();
    hud.sync(world);
  },
});

const input = new GardenInput(canvas, renderer, world, gardener, {
  onStateChanged(note) {
    audio.unlock(world.season.id, world.weather.id);
    flushAudio();
    hud.sync(world);
    if (note) hud.announce(note);
  },
  onOpenLedger() {
    audio.unlock(world.season.id, world.weather.id);
    world.openDuskLedger();
    flushAudio();
    hud.sync(world);
  },
});

renderer.resize();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let simTime = 0;

if (shot) {
  simTime = stageGameplayScene(shot, world, gardener);
  world.consumeEvents();
  const renderShot = () => {
    renderer.resize();
    hud.sync(world);
    renderer.render(world, gardener, simTime);
  };
  window.addEventListener('resize', renderShot);
  window.addEventListener('load', renderShot);
  renderShot();
  requestAnimationFrame(renderShot);
} else {
  window.addEventListener('resize', () => renderer.resize());
  hud.sync(world);
  let lastFrame = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    simTime += dt;
    input.step(dt);
    gardener.step(dt);
    world.step(dt);
    flushAudio();
    hud.sync(world);
    renderer.render(world, gardener, simTime);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
