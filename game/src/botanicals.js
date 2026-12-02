// Trellis & Trowel — Procedural multi-stage Canvas 2D botanical renderer.
// Every crop species renders an unmistakable botanical silhouette across stages 0..4 plus wilted state.

import { CROP_BY_ID } from './crops.js';

/**
 * Draw a planted crop at `(cx, cy)` inside its raised bed cell.
 * Scales smoothly with bounce feedback and gentle wind sway.
 */
export function drawCropBotanical(ctx, crop, cx, cy, time, seedOffset = 0) {
  const spec = CROP_BY_ID[crop.id];
  if (!spec) return;

  const sway = Math.sin(time * 2.1 + seedOffset * 1.37) * (crop.stage >= 2 ? 2.4 : 1.1);
  const bounce = crop.bounce > 0 ? 1 + Math.sin(crop.bounce * Math.PI) * 0.16 : 1;

  ctx.save();
  ctx.translate(cx, cy + 16);
  const stageScale = crop.stage >= 3 ? 1.22 : crop.stage === 2 ? 1.15 : 1.08;
  ctx.scale(stageScale * bounce, stageScale * (2 - bounce * 0.98 > 0.8 ? 1 / Math.sqrt(bounce) : 1));

  if (crop.wilted) {
    drawWiltedPlant(ctx, spec, sway * 0.3);
    ctx.restore();
    return;
  }

  // Soft ambient occlusion shadow beneath the plant crown
  const shadowR = 11 + crop.stage * 5.2;
  ctx.fillStyle = 'rgba(24, 15, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 6, shadowR, shadowR * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  if (crop.stage === 0) {
    drawSownSeedStage(ctx, spec);
  } else if (crop.stage === 1) {
    drawSproutStage(ctx, spec, sway);
  } else {
    switch (crop.id) {
      case 'radish':
        drawRadish(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'carrot':
        drawCarrot(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'snappea':
        drawSnapPea(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'marigold':
        drawMarigold(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'strawberry':
        drawStrawberry(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'tomato':
        drawTrellisTomato(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'sunflower':
        drawSunflower(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'lavender':
        drawLavender(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'moonmelon':
        drawMoonmelon(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'pumpkin':
        drawLanternPumpkin(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'frostkale':
        drawFrostKale(ctx, crop.stage, sway, time, seedOffset);
        break;
      case 'saffron':
        drawSnowdropSaffron(ctx, crop.stage, sway, time, seedOffset);
        break;
      default:
        drawSproutStage(ctx, spec, sway);
    }
  }

  // Gentle golden harvest shimmer on ripe (stage 4) plants
  if (crop.stage === 4) {
    drawHarvestSparkles(ctx, time + seedOffset, spec.accent);
  }

  ctx.restore();
}

function drawSownSeedStage(ctx, spec) {
  // Freshly mounded soil furrow with tucked seeds
  ctx.fillStyle = '#3f2818';
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5d3e28';
  ctx.beginPath();
  ctx.ellipse(-2, 0, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Three little tucked seeds
  ctx.fillStyle = '#e7cf98';
  for (const [sx, sy] of [[-7, 1], [1, -2], [8, 2]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, 2.7, 1.8, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Charming mini cedar seed-marker stake painted with crop accent tip
  ctx.fillStyle = '#d8b783';
  ctx.strokeStyle = '#7c5a30';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(14, -22, 8, 22, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.roundRect(14.5, -21.5, 7, 7, 1.5);
  ctx.fill();
}

function drawSproutStage(ctx, spec, sway) {
  // Raked earth collar
  ctx.fillStyle = '#472d1b';
  ctx.beginPath();
  ctx.ellipse(0, 3, 14, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin tender cotyledon stems
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = '#5fa448';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dir * 3, 2);
    ctx.quadraticCurveTo(dir * 5 + sway * 0.4, -10, dir * 4 + sway, -18);
    ctx.stroke();

    // Left and right baby leaves
    ctx.fillStyle = '#85c95e';
    ctx.beginPath();
    ctx.ellipse(dir * 4 + sway - 5.5, -19, 6.2, 3.2, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6db84b';
    ctx.beginPath();
    ctx.ellipse(dir * 4 + sway + 5.5, -19, 6.2, 3.2, 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle colored stake behind sprout for easy species reading
  ctx.fillStyle = '#d3b27e';
  ctx.fillRect(17, -15, 5, 14);
  ctx.fillStyle = spec.color;
  ctx.fillRect(17, -15, 5, 4.5);
}

function drawRadish(ctx, stage, sway) {
  // Lush scalloped radish leaf rosette
  const leafCount = stage === 2 ? 5 : 7;
  const leafScale = stage === 2 ? 0.78 : stage === 3 ? 0.94 : 1.05;
  for (let i = 0; i < leafCount; i += 1) {
    const angle = -Math.PI * 0.88 + (i / (leafCount - 1)) * Math.PI * 0.76;
    ctx.save();
    ctx.translate(0, -5);
    ctx.rotate(angle + sway * 0.025);
    ctx.fillStyle = i % 2 === 0 ? '#4d9646' : '#64b054';
    ctx.beginPath();
    ctx.ellipse(0, -16 * leafScale, 7.2 * leafScale, 15 * leafScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8cd073';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -24 * leafScale);
    ctx.stroke();
    ctx.restore();
  }

  if (stage === 3) {
    // Swelling crimson shoulder peeking above soil
    ctx.fillStyle = '#d83f50';
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 7, 0, Math.PI, 0);
    ctx.fill();
  } else if (stage === 4) {
    // Trio of plump jewel-crimson radishes bursting from dark loam
    const bulbs = [
      { x: -13, y: 1, r: 9.5 },
      { x: 13, y: 2, r: 9 },
      { x: 0, y: 4, r: 12.2 },
    ];
    for (const b of bulbs) {
      const grad = ctx.createRadialGradient(b.x - 3, b.y - 4, 2, b.x, b.y, b.r + 2);
      grad.addColorStop(0, '#f26573');
      grad.addColorStop(0.68, '#d42e42');
      grad.addColorStop(1, '#8c1a2a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();

      // Iconic white radish tip & specular highlight
      ctx.fillStyle = '#f8ecee';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + b.r * 0.62, b.r * 0.45, b.r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(b.x - b.r * 0.32, b.y - b.r * 0.3, b.r * 0.24, b.r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCarrot(ctx, stage, sway) {
  // Feathery upright fern fronds
  const fronds = stage === 2 ? 5 : 7;
  const h = stage === 2 ? 26 : stage === 3 ? 34 : 38;
  for (let i = 0; i < fronds; i += 1) {
    const spread = (i - (fronds - 1) / 2) * 0.22;
    ctx.save();
    ctx.translate(spread * 16, -2);
    ctx.rotate(spread + sway * 0.02);
    ctx.strokeStyle = i % 2 === 0 ? '#3e8640' : '#58a44d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(spread * 8, -h * 0.55, spread * 14, -h);
    ctx.stroke();

    // Feathery leaflets along stalk
    ctx.fillStyle = i % 2 === 0 ? '#55a34b' : '#73bf5f';
    for (let j = 1; j <= 4; j += 1) {
      const ly = -h * (j / 4.4);
      ctx.beginPath();
      ctx.ellipse(-5, ly, 5.5, 2.2, -0.45, 0, Math.PI * 2);
      ctx.ellipse(5, ly, 5.5, 2.2, 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (stage === 3) {
    ctx.fillStyle = '#e87f24';
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 4) {
    // Three fat glowing amber carrots shoulders peeking out of soil
    for (const [bx, by, rx, ry] of [[-13, 3, 7.5, 10], [13, 3, 7.5, 10], [0, 5, 10.5, 12]]) {
      const grad = ctx.createLinearGradient(bx - rx, by - ry, bx + rx, by + ry);
      grad.addColorStop(0, '#ffa242');
      grad.addColorStop(0.6, '#e56f1c');
      grad.addColorStop(1, '#b54c10');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - rx, by - 4);
      ctx.quadraticCurveTo(bx, by - 10, bx + rx, by - 4);
      ctx.lineTo(bx + rx * 0.42, by + ry);
      ctx.lineTo(bx - rx * 0.42, by + ry);
      ctx.closePath();
      ctx.fill();

      // Subtle carrot ridges
      ctx.strokeStyle = 'rgba(130, 52, 8, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx - rx * 0.5, by);
      ctx.lineTo(bx + rx * 0.4, by);
      ctx.moveTo(bx - rx * 0.35, by + 4);
      ctx.lineTo(bx + rx * 0.3, by + 4);
      ctx.stroke();
    }
  }
}

function drawMarigold(ctx, stage, sway, time, seedOffset) {
  // Warm golden companion aura for mature blooms
  if (stage >= 3) {
    const pulse = 0.14 + Math.sin(time * 2.8 + seedOffset) * 0.04;
    const aura = ctx.createRadialGradient(0, -14, 6, 0, -14, 38);
    aura.addColorStop(0, `rgba(255, 212, 84, ${pulse + 0.12})`);
    aura.addColorStop(1, 'rgba(255, 212, 84, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -14, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep-green serrated foliage bush
  const bushR = stage === 2 ? 15 : 21;
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#3f7c38' : '#539644';
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * bushR * 0.72 + sway * 0.3, -8 + Math.sin(a) * 9, 9.5, 5.2, a, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage === 3) {
    // Swelling amber flower buds
    for (const [fx, fy] of [[-11, -18], [0, -25], [11, -17]]) {
      ctx.fillStyle = '#477c3b';
      ctx.beginPath();
      ctx.arc(fx + sway * 0.6, fy + 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2a11c';
      ctx.beginPath();
      ctx.arc(fx + sway * 0.6, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 4) {
    // Ruffled multi-ring sunburst marigold pompoms
    const blooms = [
      { x: -14, y: -15, r: 10.5 },
      { x: 14, y: -14, r: 10 },
      { x: 0, y: -25, r: 13 },
      { x: -2, y: -6, r: 9.5 },
    ];
    for (const fl of blooms) {
      drawMarigoldPompom(ctx, fl.x + sway * 0.6, fl.y, fl.r);
    }
  }
}

function drawMarigoldPompom(ctx, fx, fy, r) {
  ctx.fillStyle = '#d96914';
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(fx + Math.cos(a) * r * 0.56, fy + Math.sin(a) * r * 0.56, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f5a51d';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.arc(fx + Math.cos(a) * r * 0.35, fy + Math.sin(a) * r * 0.35, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe169';
  ctx.beginPath();
  ctx.arc(fx, fy, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function drawStrawberry(ctx, stage, sway) {
  // Low lush crown of scalloped emerald leaves
  const leaves = stage === 2 ? 6 : 9;
  for (let i = 0; i < leaves; i += 1) {
    const a = -Math.PI + (i / (leaves - 1)) * Math.PI;
    const dist = stage === 2 ? 12 : 17;
    const lx = Math.cos(a) * dist + sway * 0.35;
    const ly = -8 + Math.sin(a) * 11;
    ctx.fillStyle = i % 2 === 0 ? '#367c40' : '#4fa153';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10.5, 7.2, a * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#79c675';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(lx, ly);
    ctx.stroke();
  }

  // White five-petal alpine strawberry blossoms
  if (stage >= 3) {
    const flowers = stage === 3 ? [[-12, -16], [0, -22], [12, -15], [-4, -9]] : [[-14, -18], [13, -17]];
    for (const [fx, fy] of flowers) {
      for (let p = 0; p < 5; p += 1) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.arc(fx + sway * 0.4 + Math.cos(pa) * 3.8, fy + Math.sin(pa) * 3.8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2be2c';
      ctx.beginPath();
      ctx.arc(fx + sway * 0.4, fy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Glossy hanging ruby strawberries
  if (stage === 4) {
    const berries = [
      { x: -15, y: -2, s: 1 },
      { x: 0, y: 1, s: 1.15 },
      { x: 15, y: -1, s: 1.02 },
      { x: -6, y: -12, s: 0.9 },
      { x: 8, y: -11, s: 0.92 },
    ];
    for (const b of berries) {
      ctx.save();
      ctx.translate(b.x + sway * 0.3, b.y);
      ctx.scale(b.s, b.s);
      const grad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 9);
      grad.addColorStop(0, '#ff5c6f');
      grad.addColorStop(0.65, '#d6233b');
      grad.addColorStop(1, '#8c1226');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-8, 2, -8, -7, 0, -6);
      ctx.bezierCurveTo(8, -7, 8, 2, 0, 8);
      ctx.fill();

      // Tiny golden seeds
      ctx.fillStyle = '#ffe58a';
      for (const [sx, sy] of [[-3, -2], [2, -2], [-1.5, 2], [2.5, 1.5], [0, 4.5]]) {
        ctx.fillRect(sx, sy, 1.2, 1.2);
      }
      // Green crown calyx
      ctx.fillStyle = '#3b8c3e';
      ctx.beginPath();
      ctx.ellipse(0, -6, 4.8, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawTrellisTomato(ctx, stage, sway) {
  const height = stage === 2 ? 38 : stage === 3 ? 52 : 58;

  // Iconic twin bamboo trellis poles tied with garden twine at the peak
  ctx.strokeStyle = '#b98f52';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-2 + sway * 0.3, -height);
  ctx.moveTo(14, 4);
  ctx.lineTo(2 + sway * 0.3, -height);
  ctx.stroke();

  // Horizontal bamboo crossbars
  ctx.strokeStyle = '#a47a3f';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-11, -14);
  ctx.lineTo(11, -14);
  if (stage >= 3) {
    ctx.moveTo(-7 + sway * 0.15, -34);
    ctx.lineTo(7 + sway * 0.15, -34);
  }
  ctx.stroke();

  // Twine knot at top
  ctx.strokeStyle = '#dec99d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-4 + sway * 0.3, -height + 4);
  ctx.lineTo(4 + sway * 0.3, -height + 4);
  ctx.stroke();

  // Lush climbing tomato foliage clusters
  const foliageNodes = [
    [-10, -10], [10, -12], [0, -22], [-9, -30], [9, -28], [0, -40],
  ].slice(0, stage === 2 ? 4 : 6);
  for (const [fx, fy] of foliageNodes) {
    ctx.fillStyle = '#2f6e36';
    ctx.beginPath();
    ctx.ellipse(fx + sway * 0.45, fy, 11, 7.5, fx * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#478f47';
    ctx.beginPath();
    ctx.ellipse(fx + sway * 0.45 - 2, fy - 2, 7.5, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage === 3) {
    // Yellow tomato star blossoms & tiny green fruits
    for (const [bx, by] of [[-8, -20], [9, -26], [-4, -38], [6, -14]]) {
      ctx.fillStyle = '#f7d13d';
      ctx.beginPath();
      ctx.arc(bx + sway * 0.45, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7db54c';
    ctx.beginPath();
    ctx.arc(4 + sway * 0.35, -18, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 4) {
    // Heavy clusters of glossy heirloom red & tangerine tomatoes
    const fruits = [
      { x: -11, y: -12, r: 7.4, col: '#d43025' },
      { x: 9, y: -15, r: 7.8, col: '#e34329' },
      { x: -3, y: -25, r: 7.2, col: '#cc2820' },
      { x: 10, y: -33, r: 6.8, col: '#ea6c28' },
      { x: -9, y: -36, r: 6.4, col: '#d43025' },
    ];
    for (const f of fruits) {
      const gx = f.x + sway * 0.48;
      const grad = ctx.createRadialGradient(gx - 2.5, f.y - 2.5, 1.2, gx, f.y, f.r);
      grad.addColorStop(0, '#ff8966');
      grad.addColorStop(0.55, f.col);
      grad.addColorStop(1, '#7d1612');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();

      // Specular shine & leafy green star top
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.arc(gx - f.r * 0.3, f.y - f.r * 0.3, f.r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#337a37';
      ctx.fillRect(gx - 2.5, f.y - f.r - 1, 5, 2.4);
    }
  }
}

function drawLavender(ctx, stage, sway, time, seedOffset) {
  if (stage >= 3) {
    const pulse = 0.12 + Math.sin(time * 2.4 + seedOffset) * 0.04;
    const aura = ctx.createRadialGradient(0, -18, 4, 0, -18, 36);
    aura.addColorStop(0, `rgba(167, 132, 232, ${pulse + 0.1})`);
    aura.addColorStop(1, 'rgba(167, 132, 232, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -18, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silvery-sage basal tuft
  for (let i = -3; i <= 3; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? '#678c77' : '#80a68e';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(i * 3, 2);
    ctx.quadraticCurveTo(i * 6 + sway * 0.3, -10, i * 8 + sway * 0.5, -18);
    ctx.stroke();
  }

  // Arching flower stalks
  const stalks = stage === 2 ? 5 : 9;
  const h = stage === 2 ? 24 : stage === 3 ? 36 : 46;
  for (let i = 0; i < stalks; i += 1) {
    const t = (i / (stalks - 1)) * 2 - 1;
    const tipX = t * 23 + sway * 0.8;
    const tipY = -h + Math.abs(t) * 11;

    ctx.strokeStyle = '#5e846b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(t * 7, -3);
    ctx.quadraticCurveTo(t * 14 + sway * 0.4, tipY * 0.55, tipX, tipY);
    ctx.stroke();

    if (stage >= 3) {
      const buds = stage === 4 ? 5 : 3;
      for (let b = 0; b < buds; b += 1) {
        const u = b / Math.max(1, buds);
        const bx = tipX - t * u * 5;
        const by = tipY + u * 15;
        ctx.fillStyle = b % 2 === 0 ? '#7e52c2' : '#b28cf0';
        ctx.beginPath();
        ctx.ellipse(bx, by, stage === 4 ? 3.8 : 2.7, 2.8, t * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawMoonmelon(ctx, stage, sway) {
  // Trailing vine & broad scalloped melon leaves
  ctx.strokeStyle = '#3f7e3d';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-24, 3);
  ctx.bezierCurveTo(-12, -12, 12, -14, 24, 2);
  ctx.stroke();

  const leafPos = [[-19, -4], [19, -4], [-10, -15], [10, -14], [0, -19]];
  for (let i = 0; i < leafPos.length; i += 1) {
    const [lx, ly] = leafPos[i];
    ctx.fillStyle = i % 2 === 0 ? '#3a7c40' : '#539c50';
    ctx.beginPath();
    ctx.ellipse(lx + sway * 0.3, ly, 11, 8, (i - 2) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage === 3) {
    // Pale golden young melon + bright lemon blossom
    ctx.fillStyle = '#c8be64';
    ctx.beginPath();
    ctx.ellipse(0, -1, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe564';
    ctx.beginPath();
    ctx.arc(13, -12, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 4) {
    // Plump luminous Honey Moonmelon with delicate pale golden ribs
    const grad = ctx.createRadialGradient(-5, -9, 3, 0, -3, 21);
    grad.addColorStop(0, '#fff7cf');
    grad.addColorStop(0.55, '#e2c459');
    grad.addColorStop(1, '#9c7c28');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -3, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Decorative honey-melon striping & curled stem
    ctx.strokeStyle = 'rgba(130, 102, 32, 0.42)';
    ctx.lineWidth = 1.6;
    for (const offset of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(offset * 0.5, -3, Math.abs(offset) + 5, 15.5, 0, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }
    ctx.strokeStyle = '#57873f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.quadraticCurveTo(6, -27, 13, -22);
    ctx.stroke();
  }
}

function drawLanternPumpkin(ctx, stage, sway) {
  // Broad rustic vine leaves
  const leaves = [[-22, -3], [22, -4], [-13, -16], [13, -15], [0, -21]];
  for (let i = 0; i < leaves.length; i += 1) {
    const [lx, ly] = leaves[i];
    ctx.fillStyle = i % 2 === 0 ? '#446f32' : '#5b8a3f';
    ctx.beginPath();
    ctx.ellipse(lx + sway * 0.25, ly, 12, 8.5, (i - 2) * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage === 3) {
    // Swelling green-gold baby gourd + orange squash blossom
    ctx.fillStyle = '#c88c2e';
    ctx.beginPath();
    ctx.ellipse(0, -1, 11, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59c27';
    ctx.beginPath();
    ctx.arc(-13, -12, 5.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 4) {
    // Ribbed glowing Lantern Pumpkin with curled woody stem
    const ribs = [
      { ox: -12, rx: 10.5, ry: 15, c0: '#f58c2b', c1: '#b84b12' },
      { ox: 12, rx: 10.5, ry: 15, c0: '#f58c2b', c1: '#b84b12' },
      { ox: -6, rx: 11, ry: 16.5, c0: '#ff9d3b', c1: '#cb5617' },
      { ox: 6, rx: 11, ry: 16.5, c0: '#ff9d3b', c1: '#cb5617' },
      { ox: 0, rx: 10, ry: 17.5, c0: '#ffb24c', c1: '#d9621c' },
    ];
    for (const r of ribs) {
      const g = ctx.createLinearGradient(r.ox, -20, r.ox, 12);
      g.addColorStop(0, r.c0);
      g.addColorStop(1, r.c1);
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(116, 42, 8, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(r.ox, -4, r.rx, r.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Specular harvest gleam & sturdy curved stem
    ctx.fillStyle = 'rgba(255, 240, 195, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-4, -10, 4, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#536e2f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(2, -31, 10, -28);
    ctx.stroke();
  }
}

function drawSnapPea(ctx, stage, sway) {
  const h = stage === 2 ? 34 : stage === 3 ? 46 : 54;

  // Woven criss-cross bamboo garden trellis
  ctx.strokeStyle = '#bfa064';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(-10 + sway * 0.2, -h);
  ctx.moveTo(16, 4);
  ctx.lineTo(10 + sway * 0.2, -h);
  ctx.moveTo(-14, -12);
  ctx.lineTo(14, -12);
  if (stage >= 3) {
    ctx.moveTo(-12 + sway * 0.1, -30);
    ctx.lineTo(12 + sway * 0.1, -30);
  }
  ctx.stroke();

  // Climbing pea vine leaves with crisp botanical ink outline
  const nodes = [[-10, -8], [10, -10], [0, -20], [-9, -30], [9, -29], [0, -40]].slice(0, stage === 2 ? 4 : 6);
  for (const [lx, ly] of nodes) {
    ctx.fillStyle = '#479445';
    ctx.strokeStyle = 'rgba(28, 56, 26, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(lx + sway * 0.35, ly, 9.5, 6.2, lx * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (stage === 3) {
    // Crisp white sweet-pea blossoms
    for (const [bx, by] of [[-8, -22], [9, -26], [-2, -38], [6, -15]]) {
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      ctx.arc(bx + sway * 0.4, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d7efc2';
      ctx.beginPath();
      ctx.arc(bx + sway * 0.4, by, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 4) {
    // Abundant hanging plump lime-green snap pea pods
    const pods = [[-11, -12, 0.3], [11, -16, -0.35], [-4, -28, 0.22], [9, -34, -0.25], [-9, -38, 0.35]];
    for (const [px, py, rot] of pods) {
      ctx.save();
      ctx.translate(px + sway * 0.45, py);
      ctx.rotate(rot);
      ctx.fillStyle = '#7ed45b';
      ctx.strokeStyle = '#2d682a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 5, 4.2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c4f29e';
      ctx.beginPath();
      ctx.arc(-1, 2, 1.5, 0, Math.PI * 2);
      ctx.arc(-1, 6, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawSunflower(ctx, stage, sway, time, seedOffset) {
  const h = stage === 2 ? 32 : stage === 3 ? 46 : 58;

  if (stage >= 3) {
    const pulse = 0.14 + Math.sin(time * 2.5 + seedOffset) * 0.04;
    const aura = ctx.createRadialGradient(sway * 0.6, -h + 4, 6, sway * 0.6, -h + 4, 38);
    aura.addColorStop(0, `rgba(255, 224, 92, ${pulse + 0.14})`);
    aura.addColorStop(1, 'rgba(255, 224, 92, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(sway * 0.6, -h + 4, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sturdy tall botanical stem
  ctx.strokeStyle = '#427f37';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(sway * 0.3, -h * 0.5, sway * 0.6, -h + 6);
  ctx.stroke();

  // Broad heart-shaped sunflower leaves
  for (const [side, ly, sc] of [[-1, -12, 1.05], [1, -18, 0.98], [-1, -28, 0.85]]) {
    ctx.fillStyle = '#4e9341';
    ctx.strokeStyle = 'rgba(30, 58, 24, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(side * 13 + sway * 0.25, ly, 12 * sc, 7.2 * sc, side * -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const hx = sway * 0.65;
  const hy = -h + 4;
  if (stage === 3) {
    ctx.fillStyle = '#46823a';
    ctx.beginPath();
    ctx.arc(hx, hy + 2, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5be22';
    ctx.beginPath();
    ctx.arc(hx, hy - 1, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 4) {
    const petals = 14;
    for (let i = 0; i < petals; i += 1) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#f7b91c' : '#ffda47';
      ctx.strokeStyle = 'rgba(150, 92, 12, 0.35)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, -14.5, 4.4, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const coreGrad = ctx.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, 10.5);
    coreGrad.addColorStop(0, '#784821');
    coreGrad.addColorStop(1, '#3b210e');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(hx, hy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfa052';
    for (let s = 0; s < 8; s += 1) {
      const sa = (s / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(hx + Math.cos(sa) * 5.2, hy + Math.sin(sa) * 5.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFrostKale(ctx, stage, sway) {
  const rings = stage === 2 ? 6 : stage === 3 ? 8 : 10;
  const rOuter = stage === 2 ? 14 : stage === 3 ? 19 : 23;
  for (let i = 0; i < rings; i += 1) {
    const a = (i / rings) * Math.PI * 2 + sway * 0.02;
    const lx = Math.cos(a) * rOuter * 0.64;
    const ly = -7 + Math.sin(a) * rOuter * 0.42;
    ctx.fillStyle = i % 2 === 0 ? '#276b59' : '#398a73';
    ctx.strokeStyle = stage === 4 ? 'rgba(198, 240, 238, 0.65)' : 'rgba(20, 56, 46, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 11, 7.4, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9be0cf';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(lx, ly);
    ctx.stroke();
  }
  if (stage >= 3) {
    ctx.fillStyle = '#5ab89d';
    ctx.beginPath();
    ctx.arc(0, -8, stage === 4 ? 9.5 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c4f2e8';
    ctx.beginPath();
    ctx.arc(-2, -10, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSnowdropSaffron(ctx, stage, sway, time, seedOffset) {
  if (stage >= 3) {
    const pulse = 0.14 + Math.sin(time * 2.6 + seedOffset) * 0.04;
    const aura = ctx.createRadialGradient(0, -16, 4, 0, -16, 34);
    aura.addColorStop(0, `rgba(182, 134, 245, ${pulse + 0.12})`);
    aura.addColorStop(1, 'rgba(182, 134, 245, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -16, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = -3; i <= 3; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? '#3f7657' : '#589471';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(i * 3, 2);
    ctx.quadraticCurveTo(i * 7 + sway * 0.4, -14, i * 10 + sway * 0.7, -24);
    ctx.stroke();
  }

  if (stage === 3) {
    for (const [bx, by] of [[-9, -20], [0, -27], [10, -19]]) {
      ctx.fillStyle = '#8b4ec9';
      ctx.beginPath();
      ctx.ellipse(bx + sway * 0.5, by, 5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 4) {
    const blooms = [[-13, -18, 0.88], [13, -17, 0.88], [0, -26, 1.08]];
    for (const [bx, by, sc] of blooms) {
      ctx.save();
      ctx.translate(bx + sway * 0.55, by);
      ctx.scale(sc, sc);
      for (const ang of [-0.55, -0.22, 0.22, 0.55]) {
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = Math.abs(ang) > 0.3 ? '#8c4ac7' : '#b47bf0';
        ctx.strokeStyle = 'rgba(72, 32, 114, 0.4)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, -6, 4.6, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = '#f04329';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const tx of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.quadraticCurveTo(tx * 0.6, -12, tx * 1.4, -14);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawWiltedPlant(ctx, spec, sway) {
  ctx.fillStyle = 'rgba(30, 20, 12, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7d6947';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(dir * 9 + sway, -12, dir * 16, -2);
    ctx.stroke();
    ctx.fillStyle = '#9b8356';
    ctx.beginPath();
    ctx.ellipse(dir * 16, -1, 7, 3.5, dir * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = spec.color;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawHarvestSparkles(ctx, t, accentColor) {
  for (let i = 0; i < 3; i += 1) {
    const phase = (t * 1.9 + i * 2.1) % (Math.PI * 2);
    const alpha = Math.max(0, Math.sin(phase));
    if (alpha < 0.2) continue;
    const sx = Math.cos(i * 2.2 + 0.5) * 20;
    const sy = -24 - Math.sin(i * 1.9) * 14 - alpha * 5;
    const size = 2.8 + alpha * 2.6;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = i === 0 ? '#fffbe0' : accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.32, -size * 0.32);
    ctx.lineTo(size, 0);
    ctx.lineTo(size * 0.32, size * 0.32);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.32, size * 0.32);
    ctx.lineTo(-size, 0);
    ctx.lineTo(-size * 0.32, -size * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Charming wild clover or dandelion tuft sprouting on empty resting loam (pull for free compost/coins!). */
export function drawWildWeed(ctx, weedKind, cx, cy, time, seedOffset = 0) {
  const sway = Math.sin(time * 2.2 + seedOffset) * 1.6;
  ctx.save();
  ctx.translate(cx, cy + 12);

  ctx.fillStyle = 'rgba(24, 15, 8, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (weedKind === 'clover') {
    const sprigs = [[-10, -4], [0, -10], [11, -3], [-4, 1], [6, 2]];
    for (const [sx, sy] of sprigs) {
      ctx.fillStyle = '#4e9649';
      for (let l = 0; l < 3; l += 1) {
        const a = (l / 3) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(sx + sway * 0.4 + Math.cos(a) * 3.6, sy + Math.sin(a) * 3.2, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8ad177';
      ctx.beginPath();
      ctx.arc(sx + sway * 0.4, sy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate white clover flower dot
    ctx.fillStyle = '#fff9eb';
    ctx.beginPath();
    ctx.arc(2 + sway * 0.5, -13, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cheerful wild golden dandelion rosette
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#47863d';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 10, -2 + Math.sin(a) * 5, 8, 3.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5c9c48';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -11, sway * 1.2, -20);
    ctx.stroke();

    ctx.fillStyle = '#f2be26';
    ctx.beginPath();
    ctx.arc(sway * 1.2, -21, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe778';
    ctx.beginPath();
    ctx.arc(sway * 1.2, -21, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Delicate arched glass bell cloche protecting tender vines on Autumn Frost Watch nights. */
export function drawGlassCloche(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy + 16);

  const grad = ctx.createLinearGradient(-26, -54, 26, 8);
  grad.addColorStop(0, 'rgba(225, 248, 255, 0.42)');
  grad.addColorStop(0.5, 'rgba(186, 232, 248, 0.16)');
  grad.addColorStop(1, 'rgba(235, 250, 255, 0.32)');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(218, 245, 255, 0.84)';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(-29, 8);
  ctx.lineTo(-27, -26);
  ctx.quadraticCurveTo(-24, -54, 0, -56);
  ctx.quadraticCurveTo(24, -54, 27, -26);
  ctx.lineTo(29, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved glass gleam highlight & brass top finial knob
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.quadraticCurveTo(-17, -38, -6, -46);
  ctx.stroke();

  ctx.fillStyle = '#d6a03c';
  ctx.strokeStyle = '#785016';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -58, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}
