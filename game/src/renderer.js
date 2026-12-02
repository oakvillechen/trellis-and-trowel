// Trellis & Trowel — Painterly 2.5D terraced kitchen garden renderer.
// Draws the sunlit courtyard, limestone paths, raised cedar beds with live moisture shading,
// copper rain barrel, compost tumbler, botanical crops, gardener, pollinators, and weather effects.

import { FIXTURES, TERRACE_BEDS, WORLD } from './config.js';
import { CROP_BY_ID } from './crops.js';
import { getNeighborSynergies } from './soil.js';
import { drawCropBotanical } from './botanicals.js';
import { drawGardener } from './gardener.js';

export class GardenRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.scaleX = 1;
    this.scaleY = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const scale = Math.min(rect.width / WORLD.width, rect.height / WORLD.height);
    this.scaleX = scale;
    this.scaleY = scale;
    this.offsetX = (rect.width - WORLD.width * scale) * 0.5;
    this.offsetY = (rect.height - WORLD.height * scale) * 0.5;
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - this.offsetX) / this.scaleX;
    const y = (clientY - rect.top - this.offsetY) / this.scaleY;
    return { x, y };
  }

  render(world, gardener, time) {
    const ctx = this.ctx;
    const cssW = this.canvas.width / this.dpr;
    const cssH = this.canvas.height / this.dpr;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Fill letterbox margins with matching warm botanical moss tone
    ctx.fillStyle = world.season.meadowBottom;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scaleX, this.scaleY);

    this.drawBackdrop(ctx, world, time);
    this.drawCourtyardPaths(ctx, world);
    this.drawFixtures(ctx, world, time);

    // Interleave terraced beds & gardener by Y depth so the gardener naturally walks in front/behind beds
    const gardenerRow = gardener.y < 292 ? 0 : gardener.y < 454 ? 1 : 2;
    for (let b = 0; b < TERRACE_BEDS.length; b += 1) {
      this.drawRaisedBed(ctx, world, b, time);
      if (b === gardenerRow) {
        drawGardener(ctx, gardener, world.activeTool, time);
      }
    }

    this.drawPollinators(ctx, world, time);
    this.drawWeatherOverlay(ctx, world, time);
    this.drawParticles(ctx, world);
    this.drawPopups(ctx, world);
    this.drawSunbeamsAndAtmosphere(ctx, world, time);

    ctx.restore();
  }

  drawBackdrop(ctx, world, time) {
    const season = world.season;

    // Distant sunlit horizon sky above the garden wall
    const sky = ctx.createLinearGradient(0, 0, 0, 140);
    sky.addColorStop(0, season.skyTop);
    sky.addColorStop(1, season.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD.width, 138);

    // Soft rolling orchard hills & distant cypress silhouettes
    ctx.fillStyle = season.id === 'autumn' ? '#b3a378' : '#a8c698';
    ctx.beginPath();
    ctx.moveTo(0, 132);
    ctx.quadraticCurveTo(220, 74, 480, 114);
    ctx.quadraticCurveTo(790, 62, 1080, 108);
    ctx.quadraticCurveTo(1200, 88, WORLD.width, 112);
    ctx.lineTo(WORLD.width, 145);
    ctx.lineTo(0, 145);
    ctx.closePath();
    ctx.fill();

    // Main sunlit meadow ground
    const meadow = ctx.createLinearGradient(0, 128, 0, WORLD.height);
    meadow.addColorStop(0, season.meadowTop);
    meadow.addColorStop(1, season.meadowBottom);
    ctx.fillStyle = meadow;
    ctx.fillRect(0, 128, WORLD.width, WORLD.height - 128);

    // Warm limestone garden back wall with mortar courses & terracotta pots
    ctx.fillStyle = '#ddd0b8';
    ctx.fillRect(0, 104, WORLD.width, 32);
    ctx.fillStyle = '#efe5d1';
    ctx.fillRect(0, 98, WORLD.width, 8);
    ctx.fillStyle = 'rgba(72, 54, 34, 0.18)';
    ctx.fillRect(0, 136, WORLD.width, 8);

    // Subtle limestone masonry seams
    ctx.strokeStyle = 'rgba(130, 108, 78, 0.28)';
    ctx.lineWidth = 1.2;
    for (let x = 24; x < WORLD.width; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, 106);
      ctx.lineTo(x, 135);
      ctx.stroke();
    }

    // Cascading hedgerow ivy & seasonal wall flowers along top stone wall
    const leafCol = season.id === 'autumn' ? '#9e7c3a' : '#4d8242';
    const blossomCol = season.id === 'spring' ? '#f9d4dc' : season.id === 'summer' ? '#ffd35c' : '#e07a3b';
    for (let x = 56; x < WORLD.width - 40; x += 116) {
      const sway = Math.sin(time * 1.4 + x * 0.02) * 1.5;
      ctx.fillStyle = leafCol;
      ctx.beginPath();
      ctx.ellipse(x + sway, 108, 22, 9, 0.12, 0, Math.PI * 2);
      ctx.ellipse(x + 14 + sway, 118, 12, 7, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = blossomCol;
      ctx.beginPath();
      ctx.arc(x - 6 + sway, 106, 3.2, 0, Math.PI * 2);
      ctx.arc(x + 9 + sway, 112, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lush side garden shrubs framing the terrace
    const hedgeColA = season.id === 'autumn' ? '#8c6934' : '#4a7a3e';
    const hedgeColB = season.id === 'autumn' ? '#b3833f' : '#63974d';
    for (let y = 165; y <= 630; y += 78) {
      this.drawShrubCluster(ctx, 16, y, 36, hedgeColA, hedgeColB);
      this.drawShrubCluster(ctx, WORLD.width - 14, y + 18, 36, hedgeColA, hedgeColB);
    }

    // Wild meadow clovers / autumn fallen leaves dotted on the lawn edges
    for (let i = 0; i < 34; i += 1) {
      const mx = 42 + ((i * 173) % 1196);
      const my = 148 + ((i * 97) % 510);
      if (mx > 132 && mx < 1148 && my > 152 && my < 615) continue;
      ctx.fillStyle = season.id === 'autumn' ? (i % 2 === 0 ? '#c96f2e' : '#d6a43e') : (i % 3 === 0 ? '#f7f2dc' : '#a9cb7f');
      ctx.beginPath();
      ctx.ellipse(mx, my, 3.8, 2.2, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawShrubCluster(ctx, x, y, r, dark, light) {
    ctx.fillStyle = 'rgba(26, 36, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 12, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    ctx.arc(x + 12, y - 10, r * 0.65, 0, Math.PI * 2);
    ctx.arc(x - 10, y + 8, r * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(x - 4, y - 8, r * 0.48, 0, Math.PI * 2);
    ctx.arc(x + 9, y - 13, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCourtyardPaths(ctx, world) {
    // Warm cream gravel & flagstone terrace apron framing all three beds
    ctx.fillStyle = world.season.stoneTint;
    ctx.strokeStyle = 'rgba(132, 108, 76, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(142, 148, 996, 486, 24);
    ctx.fill();
    ctx.stroke();

    // Subtle limestone flagstones on the walkways between beds
    ctx.fillStyle = 'rgba(255, 250, 236, 0.56)';
    for (const py of [287, 446]) {
      for (let px = 176; px < 1096; px += 62) {
        ctx.beginPath();
        ctx.roundRect(px, py, 48, 22, 8);
        ctx.fill();
      }
    }

    // Gravel path branches to Rain Barrel (left) and Compost/Market Stall (right)
    ctx.fillStyle = world.season.stoneTint;
    ctx.beginPath();
    ctx.roundRect(26, 322, 120, 84, 20);
    ctx.roundRect(1134, 312, 122, 266, 20);
    ctx.fill();
  }

  drawRaisedBed(ctx, world, bedIndex, time) {
    const bed = TERRACE_BEDS[bedIndex];
    const totalW = bed.cols * bed.cellW + (bed.cols - 1) * bed.gapX;
    const framePad = 12;
    const fx = bed.x - framePad;
    const fy = bed.y - framePad;
    const fw = totalW + framePad * 2;
    const fh = bed.cellH + framePad * 2;

    // Ground drop shadow under raised cedar box
    ctx.fillStyle = 'rgba(44, 30, 16, 0.25)';
    ctx.beginPath();
    ctx.roundRect(fx + 5, fy + 10, fw, fh + 10, 12);
    ctx.fill();

    // Front 2.5D cedar timber face
    const frontGrad = ctx.createLinearGradient(fx, fy + fh - 4, fx, fy + fh + 14);
    frontGrad.addColorStop(0, '#8a5834');
    frontGrad.addColorStop(1, '#5d3a20');
    ctx.fillStyle = frontGrad;
    ctx.beginPath();
    ctx.roundRect(fx, fy + fh - 8, fw, 20, [0, 0, 10, 10]);
    ctx.fill();

    // Top beveled cedar plank frame
    const topGrad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
    topGrad.addColorStop(0, '#c08754');
    topGrad.addColorStop(0.5, '#a86e3f');
    topGrad.addColorStop(1, '#925d33');
    ctx.fillStyle = topGrad;
    ctx.strokeStyle = '#683f20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(fx, fy, fw, fh, 10);
    ctx.fill();
    ctx.stroke();

    // Brass corner plates on cedar frame
    ctx.fillStyle = '#d4a34a';
    for (const [bx, by] of [[fx + 4, fy + 4], [fx + fw - 12, fy + 4], [fx + 4, fy + fh - 12], [fx + fw - 12, fy + fh - 12]]) {
      ctx.fillRect(bx, by, 8, 8);
    }

    // Recessed inner loam trough
    ctx.fillStyle = '#362113';
    ctx.beginPath();
    ctx.roundRect(bed.x - 4, bed.y - 4, totalW + 8, bed.cellH + 8, 6);
    ctx.fill();

    // Individual garden plots inside this raised bed
    for (let c = 0; c < bed.cols; c += 1) {
      this.drawSoilPlot(ctx, world, bedIndex, c, time);
    }

    // Crisp botanical garden plaque mounted neatly on the top cedar rail
    const labelText = bed.name.toUpperCase();
    ctx.font = '700 9.5px "Avenir Next", "Segoe UI", system-ui, sans-serif';
    const plaqueW = ctx.measureText(labelText).width + 20;
    const plaqueX = fx + (fw - plaqueW) * 0.5;
    const plaqueY = fy - 4;
    ctx.fillStyle = '#f8eed8';
    ctx.strokeStyle = '#7d5228';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(plaqueX, plaqueY, plaqueW, 14, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#472a12';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, fx + fw * 0.5, plaqueY + 10.2);

    // Crisp frost rim highlight on Frost Watch days
    if (world.weather.frostRisk) {
      ctx.strokeStyle = 'rgba(215, 240, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(fx + 2, fy + 2, fw - 4, fh - 4, 9);
      ctx.stroke();
    }
  }

  drawSoilPlot(ctx, world, bedIndex, colIndex, time) {
    const plot = world.plots[bedIndex][colIndex];
    const rect = world.getPlotRect(bedIndex, colIndex);
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;

    // Interpolate soil color cleanly from warm sun-baked sienna -> rich dark watered espresso loam
    const wetT = Math.max(0, Math.min(1, plot.moisture / 100));
    const r = Math.round(156 - wetT * 88);
    const g = Math.round(112 - wetT * 66);
    const b = Math.round(72 - wetT * 44);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 5);
    ctx.fill();

    // Soft tilled soil furrow lines
    ctx.strokeStyle = `rgba(34, 20, 10, ${0.17 + wetT * 0.18})`;
    ctx.lineWidth = 1.4;
    for (let row = 1; row <= 3; row += 1) {
      const fy = rect.y + (rect.h * row) / 4;
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, fy);
      ctx.lineTo(rect.x + rect.w - 8, fy);
      ctx.stroke();
    }

    // Subtle wet earth darkening center + crisp animated splash ring only right when watered
    if (wetT >= 0.48) {
      ctx.fillStyle = `rgba(28, 17, 9, ${0.14 + wetT * 0.12})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5, rect.w * 0.38, rect.h * 0.27, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (plot.wetFlash > 0.08) {
      ctx.strokeStyle = `rgba(148, 220, 255, ${plot.wetFlash * 0.65})`;
      ctx.lineWidth = 1.8;
      const rad = 14 + (1 - plot.wetFlash) * 20;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, rad, rad * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Golden straw mulch strands when mulched
    if (plot.mulched) {
      ctx.strokeStyle = '#d9b55c';
      ctx.lineWidth = 1.8;
      for (let s = 0; s < 8; s += 1) {
        const sx = rect.x + 12 + ((s * 23 + colIndex * 11) % (rect.w - 24));
        const sy = rect.y + 14 + ((s * 19 + bedIndex * 13) % (rect.h - 24));
        ctx.beginPath();
        ctx.moveTo(sx - 5, sy - 2);
        ctx.lineTo(sx + 5, sy + 2);
        ctx.stroke();
      }
    }

    // Organic compost gold-earth flecks when fertility is rich (>= 68%)
    if (plot.fertility >= 68) {
      ctx.fillStyle = 'rgba(218, 174, 88, 0.55)';
      for (let k = 0; k < 5; k += 1) {
        const fx = rect.x + 14 + ((k * 29 + colIndex * 7) % (rect.w - 28));
        const fy = rect.y + 14 + ((k * 31 + bedIndex * 11) % (rect.h - 28));
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle companion-boost shimmer when next to a blooming Marigold or Lavender
    const syn = getNeighborSynergies(world.plots, bedIndex, colIndex);
    if (plot.crop && (syn.hasPollinator || syn.hasSoilKeeper)) {
      ctx.strokeStyle = syn.hasPollinator ? 'rgba(247, 198, 64, 0.45)' : 'rgba(164, 134, 228, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 4);
      ctx.stroke();
    }

    // Hover & keyboard selection brackets
    const isHovered = world.hoveredPlot && world.hoveredPlot.bed === bedIndex && world.hoveredPlot.col === colIndex;
    const isSelected = world.selectedPlot && world.selectedPlot.bed === bedIndex && world.selectedPlot.col === colIndex;
    if (isHovered || isSelected) {
      ctx.strokeStyle = isHovered ? '#fff6cf' : 'rgba(255, 240, 185, 0.62)';
      ctx.lineWidth = isHovered ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.roundRect(rect.x + 1.5, rect.y + 1.5, rect.w - 3, rect.h - 3, 5);
      ctx.stroke();
    }

    // Planted botanical crop
    if (plot.crop) {
      drawCropBotanical(ctx, plot.crop, cx, cy, time, bedIndex * 9 + colIndex);

      // Gentle thirst droplet cue only when the plant actually needs water
      const spec = CROP_BY_ID[plot.crop.id];
      if (!plot.crop.wilted && spec && plot.moisture < spec.waterNeed) {
        const bob = Math.sin(time * 4.5 + colIndex) * 2.5;
        this.drawDropletBadge(ctx, rect.x + rect.w - 15, rect.y + 16 + bob);
      }

      // Crisp ready-to-harvest golden star badge on ripe crops
      if (!plot.crop.wilted && plot.crop.stage === 4) {
        const bob = Math.sin(time * 3.8 + colIndex) * 2;
        this.drawRipeBadge(ctx, rect.x + rect.w - 15, rect.y + 15 + bob);
      }
    }

    // Subtle moisture meter pill at bottom edge of plot when hovered or actively watered
    if (isHovered || plot.wetFlash > 0.15) {
      const barW = rect.w - 18;
      const bx = rect.x + 9;
      const by = rect.y + rect.h - 8;
      ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, 4.5, 2);
      ctx.fill();
      ctx.fillStyle = wetT >= 0.4 ? '#5eb9f0' : '#e08b46';
      ctx.beginPath();
      ctx.roundRect(bx, by, barW * wetT, 4.5, 2);
      ctx.fill();
    }
  }

  drawDropletBadge(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 248, 232, 0.94)';
    ctx.strokeStyle = '#3887bf';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3996d6';
    ctx.beginPath();
    ctx.moveTo(x, y - 5.5);
    ctx.bezierCurveTo(x + 4.5, y + 0.5, x + 4.2, y + 5, x, y + 5);
    ctx.bezierCurveTo(x - 4.2, y + 5, x - 4.5, y + 0.5, x, y - 5.5);
    ctx.fill();
    ctx.restore();
  }

  drawRipeBadge(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#fff3c4';
    ctx.strokeStyle = '#c47c18';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d98416';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? 5.2 : 2.3;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawFixtures(ctx, world, time) {
    // 1. Copper Rain Barrel on the left path
    const rb = FIXTURES.rainBarrel;
    ctx.save();
    ctx.translate(rb.x, rb.y);
    ctx.fillStyle = 'rgba(38, 26, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(2, 34, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const barrelGrad = ctx.createLinearGradient(-30, -24, 30, 26);
    barrelGrad.addColorStop(0, '#9e683d');
    barrelGrad.addColorStop(0.5, '#7a4b28');
    barrelGrad.addColorStop(1, '#58341b');
    ctx.fillStyle = barrelGrad;
    ctx.strokeStyle = '#472814';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-29, -24, 58, 56, 10);
    ctx.fill();
    ctx.stroke();

    // Copper hoops
    ctx.fillStyle = '#c98042';
    ctx.fillRect(-30, -10, 60, 5.5);
    ctx.fillRect(-30, 14, 60, 5.5);

    // Shimmering open rainwater surface
    ctx.fillStyle = '#53a5d9';
    ctx.beginPath();
    ctx.ellipse(0, -23, 25, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 245, 255, 0.72)';
    ctx.lineWidth = 1.6;
    const ripple = 6 + Math.sin(time * 2.5) * 4;
    ctx.beginPath();
    ctx.ellipse(0, -23, ripple + 6, (ripple + 6) * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Label pill beneath rain barrel
    ctx.fillStyle = 'rgba(250, 244, 230, 0.92)';
    ctx.strokeStyle = '#8b683b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-42, 36, 84, 21, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#263a28';
    ctx.font = '700 10.5px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RAIN BARREL', 0, 50);
    ctx.restore();

    // 2. Cedar Compost Bin on the upper-right path
    const cb = FIXTURES.compostBin;
    ctx.save();
    ctx.translate(cb.x, cb.y);
    ctx.fillStyle = 'rgba(38, 26, 14, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 32, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7e5633';
    ctx.strokeStyle = '#4e3119';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-29, -20, 58, 48, 7);
    ctx.fill();
    ctx.stroke();

    // Rich dark compost heap peeking over top
    ctx.fillStyle = '#3d2817';
    ctx.beginPath();
    ctx.ellipse(0, -18, 25, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6da84c';
    ctx.beginPath();
    ctx.ellipse(-6, -24, 6, 3.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(4, -25, 6, 3.2, 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(250, 244, 230, 0.92)';
    ctx.strokeStyle = '#8b683b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-40, 34, 80, 21, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#263a28';
    ctx.font = '700 10.5px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMPOST (${world.supplies.compost})`, 0, 48);
    ctx.restore();

    // 3. Striped Linen Market Crate on lower-right path
    const mc = FIXTURES.marketCrate;
    ctx.save();
    ctx.translate(mc.x, mc.y);
    ctx.fillStyle = 'rgba(38, 26, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden harvest crate
    ctx.fillStyle = '#ba854d';
    ctx.strokeStyle = '#694422';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-30, -10, 60, 40, 6);
    ctx.fill();
    ctx.stroke();

    // Colorful produce peeking from crate
    for (const [px, py, col] of [[-14, -10, '#d93848'], [-2, -13, '#f09c2b'], [11, -11, '#8558c4'], [4, -7, '#db4228']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Charming mini striped awning canopy above crate
    for (let s = 0; s < 5; s += 1) {
      ctx.fillStyle = s % 2 === 0 ? '#c45339' : '#fbf2de';
      ctx.fillRect(-34 + s * 13.6, -34, 13.6, 16);
    }
    ctx.strokeStyle = '#733522';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-34, -34, 68, 16);

    ctx.fillStyle = 'rgba(250, 244, 230, 0.94)';
    ctx.strokeStyle = '#8b683b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-42, 34, 84, 21, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#263a28';
    ctx.font = '700 10.5px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SEED STALL', 0, 48);
    ctx.restore();
  }

  drawPollinators(ctx, world, time) {
    for (const bug of world.pollinators) {
      ctx.save();
      ctx.translate(bug.x, bug.y);
      const dir = bug.vx >= 0 ? 1 : -1;
      ctx.scale(dir, 1);

      if (bug.kind === 'butterfly') {
        const flap = Math.abs(Math.sin(time * 9 + bug.phase));
        ctx.fillStyle = bug.color;
        ctx.beginPath();
        ctx.ellipse(-3, -4, 7.5, 5 * flap + 1.5, -0.4, 0, Math.PI * 2);
        ctx.ellipse(4, -3, 6, 4.2 * flap + 1.2, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = bug.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-1, -4);
        ctx.lineTo(-1, 3);
        ctx.stroke();
      } else {
        // Fuzzy golden bumblebee
        const buzz = Math.sin(time * 24 + bug.phase) * 1.5;
        ctx.fillStyle = 'rgba(240, 250, 255, 0.8)';
        ctx.beginPath();
        ctx.ellipse(-1, -5 + buzz * 0.4, 5, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bug.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bug.accent;
        ctx.fillRect(-1.5, -3.5, 2, 7);
        ctx.fillRect(2, -2.5, 1.8, 5);
      }
      ctx.restore();
    }
  }

  drawWeatherOverlay(ctx, world, time) {
    if (world.weather.id === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 224, 248, 0.48)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 65; i += 1) {
        const rx = ((i * 79 + time * 170) % (WORLD.width + 80)) - 40;
        const ry = ((i * 113 + time * 420) % WORLD.height);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 9, ry + 20);
        ctx.stroke();
      }
      ctx.restore();
    } else if (world.weather.id === 'frost') {
      ctx.save();
      ctx.fillStyle = 'rgba(232, 247, 255, 0.55)';
      for (let i = 0; i < 24; i += 1) {
        const fx = (i * 137 + Math.sin(time + i) * 20) % WORLD.width;
        const fy = (i * 89 + time * 22) % WORLD.height;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawParticles(ctx, world) {
    for (const pt of world.particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'drop') {
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, pt.size * 0.7, pt.size * 1.15, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'sparkle') {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(pt.x - pt.size * 0.6, pt.y - pt.size * 0.6, pt.size * 1.3, pt.size, 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawPopups(ctx, world) {
    ctx.save();
    ctx.font = '700 13.5px "Avenir Next", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const pop of world.popups) {
      const alpha = Math.max(0, Math.min(1, pop.life / 0.45));
      ctx.globalAlpha = alpha;
      const metrics = ctx.measureText(pop.text);
      const pw = metrics.width + 18;
      ctx.fillStyle = 'rgba(252, 247, 234, 0.94)';
      ctx.strokeStyle = pop.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pop.x - pw * 0.5, pop.y - 16, pw, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y - 1);
    }
    ctx.restore();
  }

  drawSunbeamsAndAtmosphere(ctx, world, time) {
    ctx.save();
    // Diagonal sunlit god-rays across the terraced garden
    if (world.weather.id !== 'rain') {
      const beam = ctx.createLinearGradient(120, 0, 740, 620);
      beam.addColorStop(0, world.season.sunColor);
      beam.addColorStop(1, 'rgba(255, 245, 210, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(140, 0);
      ctx.lineTo(490, 0);
      ctx.lineTo(860, WORLD.height);
      ctx.lineTo(390, WORLD.height);
      ctx.closePath();
      ctx.fill();
    }

    // Floating sunlit pollen motes
    for (const m of world.ambientMotes) {
      const alpha = 0.25 + Math.sin(time * 2 + m.phase) * 0.2;
      ctx.fillStyle = `rgba(255, 248, 210, ${Math.max(0.08, alpha)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm golden-hour / dusk tint as the day winds down
    if (world.timeOfDay > 0.65) {
      const duskT = Math.min(1, (world.timeOfDay - 0.65) / 0.35);
      ctx.fillStyle = `rgba(186, 102, 42, ${duskT * 0.14})`;
      ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    }
    ctx.restore();
  }
}
