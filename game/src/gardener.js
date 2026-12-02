// Trellis & Trowel — Illustrated gardener character holding the active tool
// (copper watering can with animated pour arc, harvest shears, trowel, or seed pouch).

import { WORLD } from './config.js';

export class Gardener {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 468;
    this.y = 376;
    this.targetX = 468;
    this.targetY = 376;
    this.facing = 1; // 1 right, -1 left
    this.walkPhase = 0;
    this.actionTimer = 0;
    this.actionKind = 'water';
    this.pourTarget = null;
    this.idlePhase = 0;
  }

  moveToward(tx, ty) {
    this.targetX = Math.max(96, Math.min(WORLD.width - 96, tx));
    this.targetY = Math.max(150, Math.min(622, ty));
    if (Math.abs(this.targetX - this.x) > 4) {
      this.facing = this.targetX >= this.x ? 1 : -1;
    }
  }

  /** Walk smoothly beside a plot and trigger the active tool animation (including watering arc). */
  performAt(plotX, plotY, toolId, duration = 0.72) {
    const standLeft = plotX >= 250;
    this.facing = standLeft ? 1 : -1;
    this.targetX = standLeft ? plotX - 58 : plotX + 58;
    this.targetY = plotY + 12;
    this.actionKind = toolId;
    this.actionTimer = duration;
    this.pourTarget = { x: plotX, y: plotY + 4 };
  }

  /** Instant pose placement used for crisp deterministic gameplay snapshots. */
  poseBesidePlot(plotX, plotY, toolId, pouring = false) {
    this.facing = 1;
    this.x = plotX - 70;
    this.y = plotY + 12;
    this.targetX = this.x;
    this.targetY = this.y;
    this.actionKind = toolId;
    this.actionTimer = pouring ? 0.55 : 0;
    this.pourTarget = pouring ? { x: plotX + 2, y: plotY + 6 } : null;
  }

  nudge(dx, dy, dt) {
    const speed = 250;
    this.x = Math.max(96, Math.min(WORLD.width - 96, this.x + dx * speed * dt));
    this.y = Math.max(150, Math.min(622, this.y + dy * speed * dt));
    this.targetX = this.x;
    this.targetY = this.y;
    if (dx !== 0) this.facing = dx > 0 ? 1 : -1;
    if (dx !== 0 || dy !== 0) this.walkPhase += dt * 11;
  }

  step(dt) {
    this.idlePhase += dt * 2.4;
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const stepDist = Math.min(dist, 340 * dt);
      this.x += (dx / dist) * stepDist;
      this.y += (dy / dist) * stepDist;
      this.walkPhase += dt * 12;
    }
    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
    }
  }
}

/**
 * Draw the storybook gardener character holding the gleaming copper watering can
 * (or current active tool), complete with straw sunhat, linen apron, and pouring water stream.
 */
export function drawGardener(ctx, gardener, activeTool, time) {
  const { x, y, facing, walkPhase, actionTimer, actionKind, pourTarget } = gardener;
  const bob = Math.sin(walkPhase) * 2.2 + Math.sin(time * 2.2) * 1.1;
  const isWatering = actionTimer > 0 && actionKind === 'water';
  const holdingCan = activeTool === 'water' || isWatering;
  const tilt = isWatering ? 0.22 : actionTimer > 0 ? 0.18 : 0;
  const charScale = 1.28;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(charScale, charScale);

  // Soft ground shadow beneath gardener's boots
  ctx.fillStyle = 'rgba(42, 30, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(facing, 1);

  // Garden boots
  const stride = Math.sin(walkPhase) * 4;
  ctx.fillStyle = '#5c3c24';
  roundRect(ctx, -11 - stride * 0.4, 14, 9, 13, 3);
  ctx.fill();
  roundRect(ctx, 2 + stride * 0.4, 14, 9, 13, 3);
  ctx.fill();

  // Olive canvas trousers
  ctx.fillStyle = '#486041';
  roundRect(ctx, -11, 2 + bob * 0.3, 22, 15, 4);
  ctx.fill();

  // Cream linen shirt + botanical sage garden apron
  ctx.fillStyle = '#f3e8d2';
  roundRect(ctx, -14, -22 + bob, 28, 27, 8);
  ctx.fill();

  ctx.fillStyle = '#5b7d53';
  ctx.beginPath();
  ctx.moveTo(-10, -14 + bob);
  ctx.lineTo(10, -14 + bob);
  ctx.lineTo(12, 11 + bob);
  ctx.lineTo(-12, 11 + bob);
  ctx.closePath();
  ctx.fill();

  // Apron pocket holding folded seed packet corner
  ctx.fillStyle = '#476540';
  roundRect(ctx, -7, -2 + bob, 14, 9, 2);
  ctx.fill();
  ctx.fillStyle = '#e8c47a';
  ctx.fillRect(-4, -5 + bob, 6, 4);

  // Apron straps
  ctx.strokeStyle = '#3f5a38';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, -21 + bob);
  ctx.lineTo(-7, -13 + bob);
  ctx.moveTo(7, -21 + bob);
  ctx.lineTo(7, -13 + bob);
  ctx.stroke();

  // Head & warm friendly expression
  ctx.fillStyle = '#f2c79d';
  ctx.beginPath();
  ctx.arc(0, -34 + bob, 12.5, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek & eyes
  ctx.fillStyle = 'rgba(218, 115, 92, 0.36)';
  ctx.beginPath();
  ctx.arc(6.5, -31 + bob, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2d2218';
  ctx.beginPath();
  ctx.arc(4.8, -35 + bob, 1.8, 0, Math.PI * 2);
  ctx.arc(-1.8, -35 + bob, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6c3e26';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(3.5, -31.5 + bob, 3.2, 0.15, Math.PI * 0.78);
  ctx.stroke();

  // Woven straw sunhat with terracotta botanical ribbon
  ctx.fillStyle = '#e5be6d';
  ctx.strokeStyle = '#9a712c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -42 + bob, 22, 6.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ecc97e';
  ctx.beginPath();
  ctx.arc(0, -44 + bob, 12.5, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c45b3b';
  ctx.fillRect(-12, -46 + bob, 24, 3.8);

  // Tiny leaf sprig tucked in hatband
  ctx.fillStyle = '#5c9c49';
  ctx.beginPath();
  ctx.ellipse(-9, -49 + bob, 5, 2.5, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // Front arm extending forward to hold the tool in hand
  ctx.save();
  ctx.translate(8, -14 + bob);
  ctx.rotate(tilt);

  ctx.strokeStyle = '#f3e8d2';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(14, 8);
  ctx.stroke();

  // Hand
  ctx.fillStyle = '#f2c79d';
  ctx.beginPath();
  ctx.arc(15, 9, 4.2, 0, Math.PI * 2);
  ctx.fill();

  if (holdingCan) {
    drawCopperWateringCan(ctx, 18, 12, isWatering);
  } else if (activeTool === 'harvest') {
    drawHarvestShears(ctx, 18, 9);
  } else if (activeTool === 'compost' || activeTool === 'mulch') {
    drawHandTrowel(ctx, 17, 10, activeTool === 'mulch' ? '#d9b153' : '#634329');
  } else {
    drawSeedPouch(ctx, 17, 11);
  }

  ctx.restore();
  ctx.restore();

  // Sparkling curved water pour stream anchored directly to the brass rose spout tip!
  if (isWatering && pourTarget) {
    const canRot = 0.14;
    const roseLocalX = 18 + Math.cos(canRot) * 26 - Math.sin(canRot) * -8;
    const roseLocalY = 12 + Math.sin(canRot) * 26 + Math.cos(canRot) * -8;
    const armX = 8 + Math.cos(tilt) * roseLocalX - Math.sin(tilt) * roseLocalY;
    const armY = -14 + bob + Math.sin(tilt) * roseLocalX + Math.cos(tilt) * roseLocalY;
    const spoutX = facing * armX;
    const spoutY = armY;
    const tx = (pourTarget.x - x) / charScale;
    const ty = (pourTarget.y - y) / charScale;
    drawWaterPourStream(ctx, spoutX, spoutY, tx, ty, time);
  }

  ctx.restore();
}

/** Iconic hammered-copper & brass watering can clearly legible even in thumbnail scale. */
function drawCopperWateringCan(ctx, ox, oy, pouring) {
  ctx.save();
  ctx.translate(ox, oy);
  if (pouring) ctx.rotate(0.14);

  // Rear curved brass handle
  ctx.strokeStyle = '#8b4b1e';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-9, -1, 8.5, Math.PI * 0.45, Math.PI * 1.65);
  ctx.stroke();

  // Top arch handle
  ctx.beginPath();
  ctx.arc(1, -9, 9.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Long angled spout + brass rose sprinkler head
  ctx.strokeStyle = '#c87234';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, 5);
  ctx.lineTo(24, -7);
  ctx.stroke();

  ctx.fillStyle = '#e7b54a';
  ctx.strokeStyle = '#8d5d1a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(26, -8, 4.2, 6.2, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Copper body with bright specular highlight
  const bodyGrad = ctx.createLinearGradient(-9, -8, 12, 10);
  bodyGrad.addColorStop(0, '#eb9f5b');
  bodyGrad.addColorStop(0.55, '#c96d2d');
  bodyGrad.addColorStop(1, '#8f4719');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#6c3412';
  ctx.lineWidth = 1.6;
  roundRect(ctx, -9, -8, 20, 19, 4);
  ctx.fill();
  ctx.stroke();

  // Specular gleam bar
  ctx.fillStyle = 'rgba(255, 240, 205, 0.55)';
  roundRect(ctx, -5, -5, 4, 13, 2);
  ctx.fill();

  // Water glint inside top lip
  ctx.fillStyle = '#7ec8f2';
  ctx.beginPath();
  ctx.ellipse(1, -7.5, 7, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHarvestShears(ctx, ox, oy) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.strokeStyle = '#cdd6d9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(15, -6);
  ctx.moveTo(0, 2);
  ctx.lineTo(15, 7);
  ctx.stroke();
  ctx.fillStyle = '#b45136';
  ctx.beginPath();
  ctx.arc(-2, 1, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHandTrowel(ctx, ox, oy, scoopColor) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.fillStyle = '#8b572a';
  roundRect(ctx, -4, -2, 10, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = '#aeb9be';
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.lineTo(18, 0);
  ctx.lineTo(6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = scoopColor;
  ctx.beginPath();
  ctx.arc(11, -1, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSeedPouch(ctx, ox, oy) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.fillStyle = '#f2dfb3';
  ctx.strokeStyle = '#997538';
  ctx.lineWidth = 1.5;
  roundRect(ctx, -5, -7, 13, 15, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#539448';
  ctx.beginPath();
  ctx.arc(1.5, 1, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWaterPourStream(ctx, sx, sy, tx, ty, time) {
  ctx.save();
  const midX = (sx + tx) * 0.5 + 8;
  const midY = Math.min(sy, ty) - 22;

  // Soft sunlit mist halo where water meets the loam
  const mist = ctx.createRadialGradient(tx, ty + 2, 2, tx, ty + 2, 24);
  mist.addColorStop(0, 'rgba(182, 236, 255, 0.52)');
  mist.addColorStop(1, 'rgba(182, 236, 255, 0)');
  ctx.fillStyle = mist;
  ctx.beginPath();
  ctx.arc(tx, ty + 2, 24, 0, Math.PI * 2);
  ctx.fill();

  // Shimmering fan of 7 delicate water jets from the brass sprinkler rose
  for (let s = -3; s <= 3; s += 1) {
    const spreadX = tx + s * 6.4;
    const spreadY = ty + Math.abs(s) * 2.1;
    ctx.strokeStyle = s === 0 ? 'rgba(118, 212, 255, 0.95)' : 'rgba(176, 236, 255, 0.72)';
    ctx.lineWidth = s === 0 ? 2.8 : 1.85;
    ctx.setLineDash([7, 4]);
    ctx.lineDashOffset = -time * 52 - s * 5;
    ctx.beginPath();
    ctx.moveTo(sx, sy + s * 1.2);
    ctx.quadraticCurveTo(midX + s * 3, midY, spreadX, spreadY);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Sparkling splash droplets & damp ripple ring on soil
  ctx.strokeStyle = 'rgba(138, 216, 255, 0.85)';
  ctx.lineWidth = 2.1;
  const rippleR = 10 + ((time * 24) % 14);
  ctx.beginPath();
  ctx.ellipse(tx, ty + 2, rippleR, rippleR * 0.44, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 10; i += 1) {
    const u = (time * 2.2 + i * 0.11) % 1;
    const inv = 1 - u;
    const px = inv * inv * sx + 2 * inv * u * midX + u * u * (tx + (i - 4.5) * 3.6);
    const py = inv * inv * sy + 2 * inv * u * midY + u * u * ty;
    ctx.fillStyle = i % 2 === 0 ? '#e8f9ff' : '#65c2f5';
    ctx.beginPath();
    ctx.arc(px, py, 2.5 + (i % 2) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
