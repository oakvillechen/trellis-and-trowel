// Trellis & Trowel v2 — Painterly 2.5D terraced kitchen garden renderer.
// Renders procedural watercolor grain, terracotta garden wall, Mason Bee Hotel, Copper Drip Pipes,
// Glass Frost Cloches, companion synergy arcs, flying harvest produce, pollinators, and dusk fireflies.

import { FIXTURES, TERRACE_BEDS, WORLD } from './config.js';
import { CROP_BY_ID } from './crops.js';
import { getNeighborSynergies } from './soil.js';
import { drawCropBotanical, drawGlassCloche, drawWildWeed } from './botanicals.js';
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
    this.paperPattern = this.buildPaperGrain();
  }

  /** Lightweight procedural watercolor paper grain generated once offline at startup. */
  buildPaperGrain() {
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const g = tile.getContext('2d');
    if (!g) return null;
    for (let y = 0; y < 96; y += 2) {
      for (let x = 0; x < 96; x += 2) {
        const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
        const lum = hash > 128 ? 255 : 42;
        const alpha = (hash % 18) * 0.0022;
        g.fillStyle = `rgba(${lum}, ${lum}, ${lum}, ${alpha})`;
        g.fillRect(x, y, 2, 2);
      }
    }
    return this.ctx.createPattern(tile, 'repeat');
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

    // Interleave terraced beds & gardener by Y depth so the gardener naturally walks beside beds
    const gardenerRow = gardener.y < 296 ? 0 : gardener.y < 456 ? 1 : 2;
    for (let b = 0; b < TERRACE_BEDS.length; b += 1) {
      this.drawRaisedBed(ctx, world, b, time);
      if (b === gardenerRow) {
        drawGardener(ctx, gardener, world.activeTool, time);
      }
    }

    this.drawCompanionLinks(ctx, world, time);
    this.drawFlyingProduce(ctx, world);
    this.drawPollinators(ctx, world, time);
    this.drawWeatherOverlay(ctx, world, time);
    this.drawParticles(ctx, world);
    this.drawPopups(ctx, world);
    this.drawSunbeamsAndAtmosphere(ctx, world, time);

    if (this.paperPattern) {
      ctx.fillStyle = this.paperPattern;
      ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    }

    ctx.restore();
  }

  drawBackdrop(ctx, world, time) {
    const season = world.season;

    // Distant sunlit horizon sky above the garden wall
    const sky = ctx.createLinearGradient(0, 0, 0, 142);
    sky.addColorStop(0, season.skyTop);
    sky.addColorStop(1, season.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD.width, 140);

    // Soft drifting watercolor clouds across the upper sky
    ctx.fillStyle = 'rgba(255, 252, 242, 0.48)';
    for (const [cx, cy, cw] of [[180, 74, 62], [580, 68, 76], [960, 76, 66]]) {
      const drift = Math.sin(time * 0.25 + cx) * 8;
      ctx.beginPath();
      ctx.ellipse(cx + drift, cy, cw, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + drift - cw * 0.42, cy + 4, cw * 0.55, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + drift + cw * 0.42, cy + 5, cw * 0.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft rolling orchard hills & distant cypress trees
    ctx.fillStyle = season.id === 'winter' ? '#b3c4ca' : season.id === 'autumn' ? '#b3a378' : '#a8c698';
    ctx.beginPath();
    ctx.moveTo(0, 132);
    ctx.quadraticCurveTo(220, 74, 480, 114);
    ctx.quadraticCurveTo(790, 62, 1080, 108);
    ctx.quadraticCurveTo(1200, 88, WORLD.width, 112);
    ctx.lineTo(WORLD.width, 145);
    ctx.lineTo(0, 145);
    ctx.closePath();
    ctx.fill();

    // Distant orchard cypress silhouettes
    ctx.fillStyle = season.id === 'winter' ? '#6b8580' : season.id === 'autumn' ? '#8c7e52' : '#7ea26b';
    for (const [tx, th] of [[120, 34], [148, 26], [1075, 36], [1106, 28]]) {
      ctx.beginPath();
      ctx.ellipse(tx, 102 - th * 0.3, 8, th * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main sunlit meadow ground
    const meadow = ctx.createLinearGradient(0, 128, 0, WORLD.height);
    meadow.addColorStop(0, season.meadowTop);
    meadow.addColorStop(1, season.meadowBottom);
    ctx.fillStyle = meadow;
    ctx.fillRect(0, 128, WORLD.width, WORLD.height - 128);

    // Warm limestone garden back wall with mortar courses & stone cap
    ctx.fillStyle = season.id === 'winter' ? '#d4d8dc' : '#ddd0b8';
    ctx.fillRect(0, 104, WORLD.width, 32);
    ctx.fillStyle = season.id === 'winter' ? '#eef3f7' : '#efe5d1';
    ctx.fillRect(0, 98, WORLD.width, 8);
    ctx.fillStyle = 'rgba(72, 54, 34, 0.18)';
    ctx.fillRect(0, 136, WORLD.width, 8);

    ctx.strokeStyle = 'rgba(130, 108, 78, 0.28)';
    ctx.lineWidth = 1.2;
    for (let x = 24; x < WORLD.width; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, 106);
      ctx.lineTo(x, 135);
      ctx.stroke();
    }

    // Festive market pennant bunting strung along the garden wall on Market/Festival days!
    if (world.day % 5 === 0 || world.day === 4 || world.day === 9) {
      this.drawFestivalBunting(ctx, world.season.id, time);
    }

    // Charming terracotta herb pots perched on the stone garden wall
    for (const px of [126, 336, 1046]) {
      this.drawWallTerracottaPot(ctx, px, 101, season.id, time);
    }

    // Visible Mason Bee Hotel upgrade mounted clearly on the upper-right limestone wall!
    if (world.upgrades?.beeHotel) {
      this.drawMasonBeeHotel(ctx, 1138, 114, time);
    }

    // Cascading hedgerow ivy & seasonal blossoms along top stone wall
    const leafCol = season.id === 'winter' ? '#3d6658' : season.id === 'autumn' ? '#9e7c3a' : '#4d8242';
    const blossomCol =
      season.id === 'spring'
        ? '#f9d4dc'
        : season.id === 'summer'
          ? '#ffd35c'
          : season.id === 'autumn'
            ? '#e07a3b'
            : '#d94848';
    for (let x = 56; x < WORLD.width - 40; x += 116) {
      if (world.upgrades?.beeHotel && Math.abs(x - 1138) < 46) continue;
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
    const hedgeColA = season.id === 'winter' ? '#3b5c54' : season.id === 'autumn' ? '#8c6934' : '#4a7a3e';
    const hedgeColB = season.id === 'winter' ? '#5e827a' : season.id === 'autumn' ? '#b3833f' : '#63974d';
    for (let y = 165; y <= 630; y += 78) {
      this.drawShrubCluster(ctx, 16, y, 36, hedgeColA, hedgeColB);
      this.drawShrubCluster(ctx, WORLD.width - 14, y + 18, 36, hedgeColA, hedgeColB);
    }

    // Wild meadow clovers, grass tufts & seasonal fallen leaves dotted on the lawn borders
    for (let i = 0; i < 44; i += 1) {
      const mx = 42 + ((i * 173) % 1196);
      const my = 148 + ((i * 97) % 510);
      if (mx > 136 && mx < 1144 && my > 150 && my < 632) continue;
      ctx.fillStyle = season.id === 'autumn' ? (i % 2 === 0 ? '#c96f2e' : '#d6a43e') : (i % 3 === 0 ? '#f7f2dc' : '#a9cb7f');
      ctx.beginPath();
      ctx.ellipse(mx, my, 4, 2.3, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Charming sunlit glass cold-frame conservatory nestled in the upper-left courtyard corner
    this.drawConservatoryRoof(ctx, 84, 242, season.id);
  }

  drawConservatoryRoof(ctx, cx, baseY, seasonId) {
    ctx.save();
    ctx.translate(cx, baseY);
    // Ground drop shadow
    ctx.fillStyle = 'rgba(34, 24, 14, 0.22)';
    ctx.beginPath();
    ctx.ellipse(2, 16, 40, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm brick-and-cedar base of the courtyard cold-frame conservatory
    ctx.fillStyle = '#a3643b';
    ctx.strokeStyle = '#5d361c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-34, -8, 68, 22, 4);
    ctx.fill();
    ctx.stroke();

    // Potted green starter trays visible inside the sunlit glasshouse
    ctx.fillStyle = '#4f9646';
    for (const sx of [-18, -6, 6, 18]) {
      ctx.beginPath();
      ctx.arc(sx, -11, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sunlit arched Victorian glass roof with sage-painted glazing bars
    const glass = seasonId === 'winter' ? 'rgba(218, 242, 255, 0.80)' : 'rgba(232, 249, 242, 0.72)';
    ctx.fillStyle = glass;
    ctx.strokeStyle = '#536c55';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-36, -8);
    ctx.lineTo(-34, -26);
    ctx.lineTo(0, -44);
    ctx.lineTo(34, -26);
    ctx.lineTo(36, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mullion glazing bars & sunlit glass sheen
    ctx.strokeStyle = 'rgba(84, 108, 86, 0.65)';
    ctx.lineWidth = 1.2;
    for (const mx of [-17, 0, 17]) {
      ctx.beginPath();
      ctx.moveTo(mx, -8);
      ctx.lineTo(mx, mx === 0 ? -44 : -35);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.lineTo(-4, -36);
    ctx.stroke();

    // Golden brass cupola finial
    ctx.fillStyle = '#d4a342';
    ctx.beginPath();
    ctx.arc(0, -46, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFestivalBunting(ctx, seasonId, time) {
    const palette =
      seasonId === 'spring'
        ? ['#e87d8b', '#f2c14e', '#76b368', '#fbf2db']
        : seasonId === 'summer'
          ? ['#e56b38', '#f5be3b', '#8763c7', '#fbf2db']
          : seasonId === 'autumn'
            ? ['#cf5e29', '#e5a438', '#8a5232', '#f7e4bc']
            : ['#4d88b5', '#c85046', '#e6c25e', '#f0f7fc'];
    ctx.save();
    ctx.strokeStyle = 'rgba(116, 86, 52, 0.58)';
    ctx.lineWidth = 1.2;
    for (const [x0, x1] of [[24, 198], [1072, 1252]]) {
      ctx.beginPath();
      ctx.moveTo(x0, 108);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, 125, x1, 108);
      ctx.stroke();
      for (let i = 1; i <= 5; i += 1) {
        const u = i / 6;
        const inv = 1 - u;
        const fx = inv * inv * x0 + 2 * inv * u * ((x0 + x1) * 0.5) + u * u * x1;
        const fy = inv * inv * 108 + 2 * inv * u * 125 + u * u * 108;
        const sway = Math.sin(time * 3 + i) * 1.4;
        ctx.fillStyle = palette[i % palette.length];
        ctx.beginPath();
        ctx.moveTo(fx - 5.5, fy);
        ctx.lineTo(fx + 5.5, fy);
        ctx.lineTo(fx + sway, fy + 10.5);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawWallTerracottaPot(ctx, x, y, seasonId, time) {
    const sway = Math.sin(time * 1.8 + x) * 1.2;
    ctx.save();
    ctx.translate(x, y);
    // Foliage bush in pot
    ctx.fillStyle = seasonId === 'autumn' ? '#a67b35' : '#4c8c42';
    ctx.beginPath();
    ctx.arc(-5 + sway, -12, 7.5, 0, Math.PI * 2);
    ctx.arc(5 + sway, -11, 7, 0, Math.PI * 2);
    ctx.arc(0 + sway, -16, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = seasonId === 'spring' ? '#f799ab' : seasonId === 'summer' ? '#ffd54f' : '#e3772e';
    ctx.beginPath();
    ctx.arc(-3 + sway, -16, 2.5, 0, Math.PI * 2);
    ctx.arc(4 + sway, -12, 2.3, 0, Math.PI * 2);
    ctx.fill();
    // Terracotta clay pot
    ctx.fillStyle = '#c86841';
    ctx.strokeStyle = '#7e3c20';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-10, -7);
    ctx.lineTo(10, -7);
    ctx.lineTo(7, 5);
    ctx.lineTo(-7, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9784e';
    ctx.fillRect(-11.5, -9.5, 23, 3.8);
    ctx.restore();
  }

  drawMasonBeeHotel(ctx, x, y, time) {
    ctx.save();
    ctx.translate(x, y);
    // Pitched cedar sanctuary box mounted on garden wall
    ctx.fillStyle = '#9a6536';
    ctx.strokeStyle = '#573619';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(0, -22);
    ctx.lineTo(22, -4);
    ctx.lineTo(19, 20);
    ctx.lineTo(-19, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Recessed bamboo nesting reed holes
    ctx.fillStyle = '#3b2413';
    ctx.fillRect(-14, -2, 28, 18);
    ctx.fillStyle = '#d8b46d';
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        ctx.beginPath();
        ctx.arc(-10 + c * 6.6, 3 + r * 8, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#24140a';
        ctx.beginPath();
        ctx.arc(-10 + c * 6.6, 3 + r * 8, 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d8b46d';
      }
    }

    // Little golden hover bee outside hotel entrance
    const bx = Math.cos(time * 3.5) * 14;
    const by = -14 + Math.sin(time * 5.2) * 5;
    ctx.fillStyle = '#ffd347';
    ctx.beginPath();
    ctx.ellipse(bx, by, 4, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#291f16';
    ctx.fillRect(bx - 1, by - 2.5, 1.6, 5);
    ctx.restore();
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

    // Subtle limestone flagstones with tiny sage moss tufts along walkways
    for (const py of [287, 446]) {
      for (let px = 176; px < 1096; px += 62) {
        ctx.fillStyle = 'rgba(255, 250, 236, 0.56)';
        ctx.beginPath();
        ctx.roundRect(px, py, 48, 22, 8);
        ctx.fill();
        if (px % 124 === 52) {
          ctx.fillStyle = 'rgba(110, 148, 82, 0.45)';
          ctx.beginPath();
          ctx.arc(px + 52, py + 17, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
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

    // Front 2.5D cedar timber face with woodgrain plank seam
    const frontGrad = ctx.createLinearGradient(fx, fy + fh - 4, fx, fy + fh + 14);
    frontGrad.addColorStop(0, '#8a5834');
    frontGrad.addColorStop(1, '#5d3a20');
    ctx.fillStyle = frontGrad;
    ctx.beginPath();
    ctx.roundRect(fx, fy + fh - 8, fw, 20, [0, 0, 10, 10]);
    ctx.fill();

    ctx.strokeStyle = 'rgba(54, 32, 14, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx + 10, fy + fh + 2);
    ctx.lineTo(fx + fw - 10, fy + fh + 2);
    ctx.stroke();

    // Top beveled cedar plank frame
    const topGrad = ctx.createLinearGradient(fx, fy, fx, fy + fh);
    topGrad.addColorStop(0, '#c28956');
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

    // Visible Copper Drip Irrigation Pipe along the back rim of every raised bed when upgraded!
    if (world.upgrades?.dripPipes) {
      const pipeY = bed.y - 2.5;
      ctx.strokeStyle = '#d47f3d';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(bed.x + 2, pipeY);
      ctx.lineTo(bed.x + totalW - 2, pipeY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 232, 186, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bed.x + 4, pipeY - 0.8);
      ctx.lineTo(bed.x + totalW - 4, pipeY - 0.8);
      ctx.stroke();
      for (let c = 0; c < bed.cols; c += 1) {
        const nx = bed.x + c * (bed.cellW + bed.gapX) + bed.cellW * 0.5;
        ctx.fillStyle = '#e5b249';
        ctx.beginPath();
        ctx.arc(nx, pipeY + 1.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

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

    // Companion-boost glow rim when next to a blooming Marigold or Lavender
    const syn = getNeighborSynergies(world.plots, bedIndex, colIndex);
    if (plot.crop && (syn.hasPollinator || syn.hasSoilKeeper)) {
      ctx.strokeStyle = syn.hasPollinator ? 'rgba(247, 198, 64, 0.52)' : 'rgba(164, 134, 228, 0.52)';
      ctx.lineWidth = 1.6;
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

    // Wild clover / dandelion weed on open resting soil
    if (!plot.crop && plot.weed) {
      drawWildWeed(ctx, plot.weed, cx, cy, time, bedIndex * 7 + colIndex);
    }

    // Planted botanical crop
    if (plot.crop) {
      drawCropBotanical(ctx, plot.crop, cx, cy, time, bedIndex * 9 + colIndex);

      const spec = CROP_BY_ID[plot.crop.id];
      // Arched Glass Frost Cloche over tender crops on Frost Watch nights when upgraded!
      if (world.upgrades?.glassCloche && world.weather.frostRisk && spec && !spec.frostHardy && !plot.crop.wilted) {
        drawGlassCloche(ctx, cx, cy);
      }

      if (!plot.crop.wilted && spec && plot.moisture < spec.waterNeed) {
        const bob = Math.sin(time * 4.5 + colIndex) * 2.5;
        this.drawDropletBadge(ctx, rect.x + rect.w - 15, rect.y + 16 + bob);
      }
      if (!plot.crop.wilted && plot.crop.stage === 4) {
        const bob = Math.sin(time * 3.8 + colIndex) * 2;
        this.drawRipeBadge(ctx, rect.x + rect.w - 15, rect.y + 15 + bob);
      }
    }

    // Subtle moisture bar at bottom edge when hovered or actively watered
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

  /** Draw glowing botanical synergy arcs when hovering a companion flower or boosted crop. */
  drawCompanionLinks(ctx, world, time) {
    const focus = world.hoveredPlot;
    if (!focus) return;
    const plot = world.getPlot(focus.bed, focus.col);
    if (!plot || !plot.crop || plot.crop.wilted) return;
    const spec = CROP_BY_ID[plot.crop.id];
    const center = world.getPlotCenter(focus.bed, focus.col);

    const offsets = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -time * 18;
    ctx.lineWidth = 2.2;

    for (const [dr, dc] of offsets) {
      const nb = focus.bed + dr;
      const nc = focus.col + dc;
      const nPlot = world.getPlot(nb, nc);
      if (!nPlot || !nPlot.crop || nPlot.crop.wilted) continue;
      const nSpec = CROP_BY_ID[nPlot.crop.id];

      const isSelfCompanion = spec?.companionTag && plot.crop.age >= Math.max(1, spec.daysToMature - 1);
      const isNeighborCompanion = nSpec?.companionTag && nPlot.crop.age >= Math.max(1, nSpec.daysToMature - 1);
      if (!isSelfCompanion && !isNeighborCompanion) continue;

      const tag = isSelfCompanion ? spec.companionTag : nSpec.companionTag;
      ctx.strokeStyle = tag === 'pollinator' ? 'rgba(247, 198, 56, 0.85)' : 'rgba(164, 130, 232, 0.85)';
      const nCenter = world.getPlotCenter(nb, nc);
      const mx = (center.x + nCenter.x) * 0.5;
      const my = (center.y + nCenter.y) * 0.5 - 24;
      ctx.beginPath();
      ctx.moveTo(center.x, center.y - 8);
      ctx.quadraticCurveTo(mx, my, nCenter.x, nCenter.y - 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFlyingProduce(ctx, world) {
    for (const item of world.flyingProduce) {
      const u = Math.max(0, Math.min(1, item.t));
      const inv = 1 - u;
      const ctrlX = (item.sx + item.tx) * 0.5;
      const ctrlY = Math.min(item.sy, item.ty) - 120;
      const px = inv * inv * item.sx + 2 * inv * u * ctrlX + u * u * item.tx;
      const py = inv * inv * item.sy + 2 * inv * u * ctrlY + u * u * item.ty;
      const scale = 1.15 - u * 0.35;

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'rgba(255, 248, 210, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = item.accent;
      ctx.beginPath();
      ctx.arc(-3, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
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

    ctx.fillStyle = '#c98042';
    ctx.fillRect(-30, -10, 60, 5.5);
    ctx.fillRect(-30, 14, 60, 5.5);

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

    // Gentle pulsing indicator when watering can is empty
    if (world.waterCan === 0) {
      const pulse = 0.55 + Math.sin(time * 5) * 0.35;
      ctx.strokeStyle = `rgba(82, 180, 242, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-34, -29, 68, 66, 14);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(250, 244, 230, 0.94)';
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

    ctx.fillStyle = '#3d2817';
    ctx.beginPath();
    ctx.ellipse(0, -18, 25, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6da84c';
    ctx.beginPath();
    ctx.ellipse(-6, -24, 6, 3.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(4, -25, 6, 3.2, 0.5, 0, Math.PI * 2);
    ctx.fill();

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

    ctx.fillStyle = '#ba854d';
    ctx.strokeStyle = '#694422';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-30, -10, 60, 40, 6);
    ctx.fill();
    ctx.stroke();

    for (const [px, py, col] of [[-14, -10, '#d93848'], [-2, -13, '#f09c2b'], [11, -11, '#8558c4'], [4, -7, '#db4228']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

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
    } else if (world.weather.id === 'frost' || world.weather.id === 'snow') {
      ctx.save();
      const count = world.weather.id === 'snow' ? 54 : 26;
      ctx.fillStyle = world.weather.id === 'snow' ? 'rgba(248, 252, 255, 0.84)' : 'rgba(232, 247, 255, 0.58)';
      for (let i = 0; i < count; i += 1) {
        const fx = (i * 137 + Math.sin(time * 1.4 + i) * 26) % WORLD.width;
        const fy = (i * 89 + time * (world.weather.id === 'snow' ? 42 : 22)) % WORLD.height;
        ctx.beginPath();
        ctx.arc(fx, fy, world.weather.id === 'snow' ? 2.8 + (i % 2) : 2.2, 0, Math.PI * 2);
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

    // Floating sunlit pollen motes (and warm blinking dusk fireflies when timeOfDay > 0.72)
    const isDusk = world.timeOfDay > 0.72;
    for (const m of world.ambientMotes) {
      const pulse = Math.max(0.08, 0.25 + Math.sin(time * (isDusk ? 3.4 : 2) + m.phase) * 0.28);
      if (isDusk) {
        ctx.fillStyle = `rgba(255, 225, 112, ${pulse * 1.4})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 1.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255, 248, 210, ${pulse})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Warm golden sunrise light wash right after waking up at dawn
    if (world.sunriseTimer > 0) {
      const t = world.sunriseTimer / 1.4;
      ctx.fillStyle = `rgba(255, 232, 152, ${t * 0.28})`;
      ctx.fillRect(0, 0, WORLD.width, WORLD.height);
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
