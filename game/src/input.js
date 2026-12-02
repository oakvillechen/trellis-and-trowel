// Trellis & Trowel — Responsive desktop keyboard & mouse input controller.

import { CROPS } from './crops.js';
import { FIXTURES, TERRACE_BEDS, TOOLS } from './config.js';

export class GardenInput {
  constructor(canvas, renderer, world, gardener, callbacks) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.world = world;
    this.gardener = gardener;
    this.callbacks = callbacks;
    this.keys = new Set();
    this.dragging = false;
    this.lastDraggedPlot = null;
    this.bindEvents();
  }

  bindEvents() {
    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this.renderer.clientToWorld(e.clientX, e.clientY);
      const hit = this.world.hitTestPlot(pt.x, pt.y);
      this.world.hoveredPlot = hit;
      const fixture = this.world.hitTestFixture(pt.x, pt.y);
      this.canvas.style.cursor = hit || fixture ? 'pointer' : 'default';

      if (this.dragging && hit) {
        const key = `${hit.bed}:${hit.col}`;
        if (key !== this.lastDraggedPlot) {
          this.lastDraggedPlot = key;
          this.actOnPlot(hit.bed, hit.col);
        }
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.world.phase !== 'play') return;
      const pt = this.renderer.clientToWorld(e.clientX, e.clientY);
      const hit = this.world.hitTestPlot(pt.x, pt.y);
      if (hit) {
        const center = this.world.getPlotCenter(hit.bed, hit.col);
        const result = this.world.smartInteractPlot(hit.bed, hit.col);
        const visualTool = result.action === 'water' ? 'water' : result.action === 'harvest' ? 'harvest' : this.world.activeTool;
        this.gardener.performAt(center.x, center.y, visualTool, visualTool === 'water' ? 0.85 : 0.45);
        this.callbacks.onStateChanged();
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.world.phase !== 'play') return;
      const pt = this.renderer.clientToWorld(e.clientX, e.clientY);
      const hit = this.world.hitTestPlot(pt.x, pt.y);
      if (!hit) return;
      const center = this.world.getPlotCenter(hit.bed, hit.col);
      const res = this.world.smartInteractPlot(hit.bed, hit.col);
      const visualTool = res.action === 'water' ? 'water' : res.action === 'harvest' || res.action === 'weed' ? 'harvest' : 'seed:radish';
      this.gardener.performAt(center.x, center.y, visualTool, visualTool === 'water' ? 0.85 : 0.45);
      this.callbacks.onStateChanged();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.world.phase !== 'play') return;
      const pt = this.renderer.clientToWorld(e.clientX, e.clientY);
      const fixture = this.world.hitTestFixture(pt.x, pt.y);
      if (fixture === 'rainBarrel') {
        this.gardener.moveToward(FIXTURES.rainBarrel.x + 56, FIXTURES.rainBarrel.y + 8);
        this.world.refillWateringCan();
        this.callbacks.onStateChanged();
        return;
      }
      if (fixture === 'compostBin') {
        this.gardener.moveToward(FIXTURES.compostBin.x - 56, FIXTURES.compostBin.y + 8);
        if (this.world.buySupply('compost')) {
          this.world.addPopup(FIXTURES.compostBin.x - 16, FIXTURES.compostBin.y - 36, '+1 Compost Bag', '#6b4e1e');
        } else {
          this.world.addPopup(FIXTURES.compostBin.x - 16, FIXTURES.compostBin.y - 36, 'Need 14g for Compost', '#b85038');
        }
        this.callbacks.onStateChanged();
        return;
      }
      if (fixture === 'marketCrate') {
        this.callbacks.onOpenLedger();
        return;
      }

      const hit = this.world.hitTestPlot(pt.x, pt.y);
      if (hit) {
        this.dragging = true;
        this.lastDraggedPlot = `${hit.bed}:${hit.col}`;
        this.actOnPlot(hit.bed, hit.col);
      } else {
        this.gardener.moveToward(pt.x, pt.y);
      }
    });

    window.addEventListener('pointerup', () => {
      this.dragging = false;
      this.lastDraggedPlot = null;
    });

    window.addEventListener('keydown', (e) => {
      if (this.world.phase !== 'play') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        this.keys.add(k);
        this.stepKeyboardSelection(k);
        e.preventDefault();
        return;
      }

      for (const tool of TOOLS) {
        if (k === tool.key) {
          this.world.selectTool(tool.id);
          this.callbacks.onStateChanged(`Selected ${tool.name}`);
          return;
        }
      }

      for (const crop of CROPS) {
        if (k === crop.key) {
          this.world.selectTool(`seed:${crop.id}`);
          this.callbacks.onStateChanged(`Selected ${crop.name} seeds`);
          return;
        }
      }

      if (k === ' ' || k === 'e') {
        e.preventDefault();
        const sel = this.world.selectedPlot ?? { bed: 1, col: 3 };
        this.actOnPlot(sel.bed, sel.col);
      } else if (k === 'r') {
        this.gardener.moveToward(FIXTURES.rainBarrel.x + 56, FIXTURES.rainBarrel.y + 8);
        this.world.refillWateringCan();
        this.callbacks.onStateChanged(`Watering can ${this.world.waterCan}/${this.world.waterCanMax}`);
      } else if (k === 'm' || k === 'enter') {
        e.preventDefault();
        this.callbacks.onOpenLedger();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
  }

  stepKeyboardSelection(k) {
    const sel = this.world.selectedPlot ?? { bed: 1, col: 3 };
    let { bed, col } = sel;
    if (k === 'arrowup' || k === 'w') bed = Math.max(0, bed - 1);
    if (k === 'arrowdown' || k === 's') bed = Math.min(TERRACE_BEDS.length - 1, bed + 1);
    if (k === 'arrowleft' || k === 'a') col = Math.max(0, col - 1);
    if (k === 'arrowright' || k === 'd') col = Math.min(TERRACE_BEDS[bed].cols - 1, col + 1);
    this.world.selectedPlot = { bed, col };
    const center = this.world.getPlotCenter(bed, col);
    this.gardener.moveToward(center.x - 58, center.y + 12);
    this.callbacks.onStateChanged();
  }

  actOnPlot(bed, col) {
    const center = this.world.getPlotCenter(bed, col);
    const result = this.world.interactPlot(bed, col);
    const visualTool = result.action === 'harvest' ? 'harvest' : this.world.activeTool;
    this.gardener.performAt(center.x, center.y, visualTool, visualTool === 'water' ? 0.85 : 0.45);
    this.callbacks.onStateChanged();
  }

  step(dt) {
    if (this.world.phase !== 'play') return;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      this.gardener.nudge(dx, dy, dt);
    }
  }
}
