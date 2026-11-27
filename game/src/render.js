// Gobble Dash — every pixel the game draws. Canvas 2D only, all art is
// procedural: a sunset farm with parallax hills, a red barn and fences,
// the turkey hero with a fanned tail, Farmer Gruff with his carving
// knife, glowing ovens, haystacks to hide in, and the Freedom Forest
// gate at the end of the run. Screens (title, caught, escaped) and the
// HUD are drawn here too; the simulation lives in world.js.

import {
  VIEW_W, VIEW_H, GROUND_Y, GOAL_METRES, TURKEY_X, GAP_MIN_DANGER, COLORS,
} from './config.js';

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function shadowText(ctx, str, x, y, size, color) {
  text(ctx, str, x + 3, y + 4, size, 'rgba(43,22,8,0.45)');
  text(ctx, str, x, y, size, color);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------- sky

export function drawBackground(ctx, world, time) {
  const stage = world.stage;
  const scroll = world.metres / 0.055; // total pixels travelled

  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.sky[0]);
  sky.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Low harvest sun and a few slow clouds.
  ctx.fillStyle = 'rgba(255,236,170,0.9)';
  ctx.beginPath();
  ctx.arc(812, 108, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,244,214,0.55)';
  for (const [cx, cy, s] of [[180, 74, 1], [520, 52, 0.7], [700, 150, 0.55]]) {
    const drift = ((cx - scroll * 0.05) % (VIEW_W + 220) + VIEW_W + 220) % (VIEW_W + 220) - 110;
    ctx.beginPath();
    ctx.ellipse(drift, cy, 52 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 30 * s, cy + 4 * s, 36 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hills.
  ctx.fillStyle = stage.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = GROUND_Y - 118 - Math.sin((x + scroll * 0.18) * 0.006) * 34 - Math.sin((x + scroll * 0.18) * 0.017) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  drawBarnAndTrees(ctx, scroll, world.stageIndex);
  drawFenceLine(ctx, scroll);

  // Ground: grass strip over a dirt path.
  ctx.fillStyle = stage.field;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 12);
  ctx.fillStyle = COLORS.grassDark;
  ctx.fillRect(0, GROUND_Y + 12, VIEW_W, 4);
  ctx.fillStyle = COLORS.dirt;
  ctx.fillRect(0, GROUND_Y + 26, VIEW_W, VIEW_H - GROUND_Y - 26);
  // Path stones scrolling at full speed sell the run.
  ctx.fillStyle = COLORS.dirtDark;
  const stoneGap = 74;
  for (let x = -(scroll % stoneGap); x < VIEW_W; x += stoneGap) {
    ctx.beginPath();
    ctx.ellipse(x + 20, GROUND_Y + 52 + ((x * 37) % 23), 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawAmbientLeaves(ctx, time, world.stageIndex);
  drawFinishGate(ctx, world);
}

function drawBarnAndTrees(ctx, scroll, stageIndex) {
  // A repeating 720px scenery tile: barn, silo, then autumn trees whose
  // crowns thicken into forest as the stages pass.
  const tile = 720;
  const off = -((scroll * 0.42) % tile);
  for (let base = off - tile; base < VIEW_W + tile; base += tile) {
    // Barn.
    ctx.fillStyle = COLORS.barnRoof;
    ctx.beginPath();
    ctx.moveTo(base + 60, GROUND_Y - 148);
    ctx.lineTo(base + 130, GROUND_Y - 196);
    ctx.lineTo(base + 200, GROUND_Y - 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.barnRed;
    ctx.fillRect(base + 74, GROUND_Y - 148, 112, 92);
    ctx.fillStyle = '#7e1d13';
    ctx.fillRect(base + 112, GROUND_Y - 116, 36, 60);
    ctx.strokeStyle = '#f3e2c2';
    ctx.lineWidth = 3;
    ctx.strokeRect(base + 112, GROUND_Y - 116, 36, 60);
    ctx.beginPath();
    ctx.moveTo(base + 112, GROUND_Y - 116);
    ctx.lineTo(base + 148, GROUND_Y - 56);
    ctx.moveTo(base + 148, GROUND_Y - 116);
    ctx.lineTo(base + 112, GROUND_Y - 56);
    ctx.stroke();
    // Silo.
    ctx.fillStyle = '#9aa3ab';
    ctx.fillRect(base + 216, GROUND_Y - 168, 34, 112);
    ctx.beginPath();
    ctx.arc(base + 233, GROUND_Y - 168, 17, Math.PI, 0);
    ctx.fill();
    // Trees: the later the stage, the more of them.
    const treeCount = 2 + stageIndex;
    for (let i = 0; i < treeCount; i++) {
      const tx = base + 320 + i * 105;
      const th = 74 + ((i * 53) % 30);
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(tx - 5, GROUND_Y - th * 0.45, 10, th * 0.45);
      const crown = ['#c65a24', '#d97b2f', '#a34e2d'][i % 3];
      ctx.fillStyle = crown;
      ctx.beginPath();
      ctx.arc(tx, GROUND_Y - th * 0.45 - th * 0.3, th * 0.36, 0, Math.PI * 2);
      ctx.arc(tx - th * 0.24, GROUND_Y - th * 0.45 - th * 0.16, th * 0.26, 0, Math.PI * 2);
      ctx.arc(tx + th * 0.24, GROUND_Y - th * 0.45 - th * 0.16, th * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pumpkins resting in the field.
    for (const px of [286, 640]) {
      ctx.fillStyle = '#e07b24';
      ctx.beginPath();
      ctx.ellipse(base + px, GROUND_Y - 10, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d7d2a';
      ctx.fillRect(base + px - 2, GROUND_Y - 24, 4, 6);
    }
  }
}

function drawFenceLine(ctx, scroll) {
  ctx.strokeStyle = COLORS.fence;
  ctx.fillStyle = COLORS.fence;
  ctx.lineWidth = 5;
  const gap = 92;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 44);
  ctx.lineTo(VIEW_W, GROUND_Y - 44);
  ctx.moveTo(0, GROUND_Y - 22);
  ctx.lineTo(VIEW_W, GROUND_Y - 22);
  ctx.stroke();
  for (let x = -(scroll * 0.8 % gap); x < VIEW_W; x += gap) {
    ctx.fillRect(x, GROUND_Y - 56, 7, 56);
  }
}

function drawAmbientLeaves(ctx, time, stageIndex) {
  ctx.save();
  const shades = ['rgba(217,123,47,0.7)', 'rgba(184,82,42,0.7)', 'rgba(232,161,60,0.7)'];
  const count = 6 + stageIndex * 3;
  for (let i = 0; i < count; i++) {
    const seed = i * 197.3;
    const x = ((seed + time * (14 + (i % 4) * 6)) % (VIEW_W + 60)) - 30;
    const y = ((seed * 1.7 + time * (26 + (i % 3) * 9)) % (GROUND_Y - 40)) + 10;
    ctx.fillStyle = shades[i % shades.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * (1 + (i % 3)) + seed);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawFinishGate(ctx, world) {
  const metresLeft = GOAL_METRES - world.metres;
  if (metresLeft > 60) return;
  const gateX = TURKEY_X + metresLeft / 0.055;
  if (gateX > VIEW_W + 160) return;
  // Two tall posts and a banner: the way into the Freedom Forest.
  ctx.fillStyle = '#4c3016';
  ctx.fillRect(gateX - 8, GROUND_Y - 218, 16, 218);
  ctx.fillRect(gateX + 138, GROUND_Y - 218, 16, 218);
  ctx.fillStyle = '#31517d';
  roundRect(ctx, gateX - 26, GROUND_Y - 246, 198, 44, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.cream;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'FREEDOM FOREST', gateX + 73, GROUND_Y - 224, 17, COLORS.cream);
  // Dark green depth beyond the gate.
  const grad = ctx.createLinearGradient(gateX, 0, gateX + 146, 0);
  grad.addColorStop(0, 'rgba(28,54,22,0)');
  grad.addColorStop(1, 'rgba(28,54,22,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(gateX + 8, GROUND_Y - 202, 138, 202);
}

// ---------------------------------------------------------------- actors

export function drawTurkey(ctx, world, time) {
  const t = world.turkey;
  const x = TURKEY_X;
  const feet = t.feetY;
  const ducking = t.ducking && t.grounded;
  if (t.invulnT > 0 && world.caughtT <= 0 && Math.floor(time * 14) % 2 === 0) {
    ctx.globalAlpha = 0.45; // blink while untouchable after a stumble
  }
  ctx.save();
  ctx.translate(x, feet);
  if (t.stumbleT > 0) ctx.rotate(-0.16);
  if (ducking) ctx.scale(1.12, 0.78);

  const legSwing = t.grounded ? Math.sin(t.runPhase * 2.2) * 13 : 4;
  // Legs.
  ctx.strokeStyle = '#e07b24';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  for (const s of [1, -1]) {
    const lx = s * legSwing * 0.6;
    const ly = t.grounded ? Math.max(0, s * legSwing) * -0.4 : 7;
    ctx.beginPath();
    ctx.moveTo(s * 4, -20);
    ctx.lineTo(lx, -8 + ly * 0.3);
    ctx.lineTo(lx + 5, 0);
    ctx.stroke();
  }
  // Tail fan: five feathers fanned wide, tipped in cream and rust.
  const fan = t.grounded ? 0.5 + Math.sin(t.runPhase * 2.2) * 0.05 : 0.85;
  for (let i = -2; i <= 2; i++) {
    const a = -2.2 + i * 0.32 * fan - 0.4;
    const len = 44 - Math.abs(i) * 5;
    ctx.save();
    ctx.translate(-24, -40);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? COLORS.turkeyDark : '#a8743c';
    ctx.beginPath();
    ctx.ellipse(-len / 2, 0, len / 2, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc3';
    ctx.beginPath();
    ctx.ellipse(-len + 7, 0, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = COLORS.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -36, 33, 24, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.turkeyLight;
  ctx.beginPath();
  ctx.ellipse(6, -30, 22, 15, -0.12, 0, Math.PI * 2);
  ctx.fill();
  // Wing: flaps hard while airborne, folds while running.
  const wingA = t.grounded ? Math.sin(t.runPhase * 2.2) * 0.14 : Math.sin(time * 26) * 0.7 - 0.3;
  ctx.save();
  ctx.translate(-2, -40);
  ctx.rotate(wingA);
  ctx.fillStyle = COLORS.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-6, 4, 20, 10.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Neck and head, stretched forward in a panic.
  const headY = ducking ? -44 : -58;
  ctx.strokeStyle = COLORS.turkeyBlue;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(22, -44);
  ctx.quadraticCurveTo(36, -52, 40, headY + 6);
  ctx.stroke();
  ctx.fillStyle = COLORS.turkeyBlue;
  ctx.beginPath();
  ctx.arc(43, headY, 11.5, 0, Math.PI * 2);
  ctx.fill();
  // Wattle and snood.
  ctx.fillStyle = COLORS.turkeyRed;
  ctx.beginPath();
  ctx.ellipse(47, headY + 9, 4.5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(52, headY - 3, 3, 6.5, 0.7, 0, Math.PI * 2);
  ctx.fill();
  // Beak and a wide, worried eye.
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath();
  ctx.moveTo(52, headY - 2);
  ctx.lineTo(66, headY + 1);
  ctx.lineTo(52, headY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(45, headY - 3, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(46.5, headY - 3, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

  // Dizzy stars after a stumble.
  if (t.stumbleT > 0) {
    ctx.fillStyle = COLORS.gold;
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      text(ctx, '✦', x + 30 + Math.cos(a) * 16, feet - 84 + Math.sin(a) * 6, 13, COLORS.gold);
    }
  }
}

export function drawFarmer(ctx, world, time) {
  const f = world.farmer;
  const x = world.farmerX();
  if (x < -90) return;
  const searching = f.state === 'search';
  ctx.save();
  ctx.translate(x, GROUND_Y);
  if (f.lungeT > 0) ctx.rotate(0.13); // leaning hard into the lunge
  const swing = searching ? 0 : Math.sin(f.runPhase * 2.4) * 15;
  // Legs in overalls.
  ctx.strokeStyle = '#31517d';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const s of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(s * swing, -20);
    ctx.lineTo(s * swing + 4, 0);
    ctx.stroke();
  }
  // Boots.
  ctx.fillStyle = '#3a2410';
  for (const s of [1, -1]) ctx.fillRect(s * swing - 2, -5, 15, 6);
  // Torso: red plaid shirt.
  ctx.fillStyle = COLORS.farmerShirt;
  roundRect(ctx, -17, -96, 36, 54, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,20,10,0.5)';
  ctx.lineWidth = 2;
  for (const px of [-6, 6]) {
    ctx.beginPath();
    ctx.moveTo(px, -96);
    ctx.lineTo(px, -42);
    ctx.stroke();
  }
  // Back arm pumping; front arm holds the carving knife high.
  ctx.strokeStyle = COLORS.farmerSkin;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-12, -88);
  ctx.lineTo(-24, -66 + swing * 0.5);
  ctx.stroke();
  const windup = f.windupT > 0;
  ctx.beginPath();
  ctx.moveTo(14, -88);
  if (searching) ctx.lineTo(30, -102); // hand shading his eyes
  else if (windup) ctx.lineTo(34, -112);
  else ctx.lineTo(30, -74 + Math.sin(f.runPhase * 2.4) * 7);
  ctx.stroke();
  if (!searching) drawKnifeShape(ctx, windup ? 40 : 36, windup ? -118 : -78, windup ? -0.5 : 0.35, 1);
  // Head with straw hat and a very determined face.
  ctx.fillStyle = COLORS.farmerSkin;
  ctx.beginPath();
  ctx.arc(2, -110, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.farmerHat;
  ctx.beginPath();
  ctx.ellipse(2, -120, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9, -136, 22, 13);
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(7, -111, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -119);
  ctx.lineTo(11, -117);
  ctx.stroke(); // stern brow
  ctx.restore();

  if (searching) {
    shadowText(ctx, '?', x + 6, GROUND_Y - 158 + Math.sin(time * 3) * 3, 30, COLORS.cream);
  } else if (f.gap < GAP_MIN_DANGER) {
    shadowText(ctx, '!', x + 6, GROUND_Y - 158 + Math.sin(time * 9) * 3, 30, '#ff5a3c');
  }
}

export function drawKnifeShape(ctx, x, y, rot, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLORS.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(30, -3.5);
  ctx.quadraticCurveTo(38, 0, 30, 3);
  ctx.lineTo(0, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.knifeHandle;
  roundRect(ctx, -15, -4, 15, 8, 3);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- field

export function drawObstacles(ctx, world, time, behindTurkey) {
  for (const o of world.obstacles) {
    if ((o.kind === 'haystack') !== behindTurkey) continue;
    if (o.kind === 'knife') {
      drawKnifeShape(ctx, o.x + 20, o.y, o.spin, 1.25);
      continue;
    }
    const baseY = GROUND_Y;
    if (o.kind === 'oven') {
      const x = o.x;
      ctx.fillStyle = COLORS.ovenBody;
      roundRect(ctx, x, baseY - o.h, o.w, o.h, 5);
      ctx.fill();
      // Fire window, flickering.
      const flick = 0.75 + Math.sin(time * 17 + o.x) * 0.25;
      ctx.fillStyle = `rgba(255,${Math.floor(110 * flick)},38,0.95)`;
      roundRect(ctx, x + 12, baseY - o.h + 14, o.w - 24, o.h - 24, 4);
      ctx.fill();
      ctx.fillStyle = '#ffd9a0';
      ctx.beginPath();
      ctx.ellipse(x + o.w / 2, baseY - 12, 9 * flick, 6 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22242c';
      ctx.fillRect(x + 8, baseY - o.h - 8, 10, 10); // stovepipe
      for (const bx of [16, 34]) {
        ctx.fillStyle = '#191b21';
        ctx.beginPath();
        ctx.arc(x + bx, baseY - o.h + 7, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, 'HOT', x + o.w / 2, baseY - o.h - 16, 10, '#ff8a4d');
    } else if (o.kind === 'bale') {
      const x = o.x + o.w / 2;
      const y = baseY - o.h / 2;
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(x, y, o.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b9822e';
      ctx.lineWidth = 3;
      for (const r of [o.w * 0.34, o.w * 0.2, o.w * 0.08]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.moveTo(x - o.w / 2, y);
      ctx.lineTo(x + o.w / 2, y);
      ctx.stroke();
    } else if (o.kind === 'haystack') {
      const x = o.x;
      ctx.fillStyle = '#c99334';
      ctx.beginPath();
      ctx.ellipse(x + o.w / 2, baseY - o.h * 0.42, o.w * 0.52, o.h * 0.46, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#dca844';
      ctx.beginPath();
      ctx.ellipse(x + o.w / 2, baseY - o.h * 0.62, o.w * 0.36, o.h * 0.34, 0, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(138,90,43,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const sx = x + 12 + i * 14;
        ctx.beginPath();
        ctx.moveTo(sx, baseY - 6);
        ctx.lineTo(sx + 6, baseY - o.h * (0.4 + (i % 3) * 0.14));
        ctx.stroke();
      }
      // A pitchfork stuck in the top.
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x + o.w * 0.72, baseY - o.h - 16);
      ctx.lineTo(x + o.w * 0.62, baseY - o.h * 0.62);
      ctx.stroke();
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = 'rgba(74,48,24,0.9)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, baseY + 6, o.w / 2, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,180,0.35)';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2 - 8, baseY + 4, o.w / 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPickups(ctx, world, time) {
  for (const p of world.pickups) {
    const bobY = Math.sin(p.bob + time * 2) * 4;
    const y = p.y + bobY;
    ctx.save();
    ctx.translate(p.x, y);
    if (p.golden) {
      ctx.fillStyle = 'rgba(255,214,80,0.3)';
      ctx.beginPath();
      ctx.arc(0, 0, 24 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Husk leaves.
    ctx.fillStyle = COLORS.cornGreen;
    ctx.beginPath();
    ctx.ellipse(-8, 13, 9, 4.5, -0.7, 0, Math.PI * 2);
    ctx.ellipse(8, 13, 9, 4.5, 0.7, 0, Math.PI * 2);
    ctx.fill();
    // The cob.
    ctx.fillStyle = p.golden ? '#ffe066' : COLORS.cornYellow;
    roundRect(ctx, -9, -17, 18, 32, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(184,130,46,0.6)';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.beginPath();
        ctx.arc(-5 + c * 5, -11 + r * 7.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- HUD

export function drawHud(ctx, world, state) {
  // Score, top left.
  ctx.fillStyle = 'rgba(43,22,8,0.55)';
  roundRect(ctx, 14, 12, 196, 62, 9);
  ctx.fill();
  text(ctx, 'SCORE', 30, 30, 12, '#f7cf8a', 'left');
  text(ctx, String(Math.floor(world.score)), 30, 56, 26, COLORS.cream, 'left');
  text(ctx, `BEST ${Math.floor(state.best)}`, 196, 30, 12, '#f7cf8a', 'right');

  // Lives, top right: little turkey heads.
  for (let i = 0; i < 3; i++) {
    const x = VIEW_W - 40 - i * 40;
    ctx.globalAlpha = i < world.lives ? 1 : 0.25;
    ctx.fillStyle = COLORS.turkeyBlue;
    ctx.beginPath();
    ctx.arc(x, 36, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a03c';
    ctx.beginPath();
    ctx.moveTo(x + 9, 33);
    ctx.lineTo(x + 20, 36);
    ctx.lineTo(x + 9, 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.turkeyRed;
    ctx.beginPath();
    ctx.ellipse(x + 3, 45, 3.6, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  text(ctx, 'LIVES', VIEW_W - 26, 64, 11, COLORS.cream, 'right');

  // Distance progress to the forest, top centre.
  const barW = 380;
  const barX = (VIEW_W - barW) / 2;
  ctx.fillStyle = 'rgba(43,22,8,0.55)';
  roundRect(ctx, barX - 12, 12, barW + 24, 46, 9);
  ctx.fill();
  ctx.fillStyle = '#4c3016';
  roundRect(ctx, barX, 34, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = COLORS.cornGreen;
  roundRect(ctx, barX, 34, barW * Math.min(1, world.metres / GOAL_METRES), 10, 5);
  ctx.fill();
  text(ctx, '🌲', barX + barW + 2, 30, 15, COLORS.cream, 'left');
  text(ctx, `${Math.floor(world.metres)} m / ${GOAL_METRES} m`, VIEW_W / 2, 22, 13, COLORS.cream);

  // Farmer gap meter, bottom left: how much breathing room is left.
  const gapW = 210;
  ctx.fillStyle = 'rgba(43,22,8,0.55)';
  roundRect(ctx, 14, VIEW_H - 52, gapW + 20, 38, 9);
  ctx.fill();
  text(ctx, 'FARMER', 26, VIEW_H - 33, 12, '#f7cf8a', 'left');
  const frac = world.farmer.gap / 430;
  ctx.fillStyle = '#4c3016';
  roundRect(ctx, 96, VIEW_H - 42, gapW - 70, 12, 6);
  ctx.fill();
  ctx.fillStyle = frac < 0.28 ? '#ff5a3c' : frac < 0.55 ? '#f7b731' : '#7fae3f';
  roundRect(ctx, 96, VIEW_H - 42, (gapW - 70) * frac, 12, 6);
  ctx.fill();

  // Sound hint, bottom right.
  text(ctx, state.muted ? 'M — sound off' : 'M — sound on', VIEW_W - 16, VIEW_H - 24, 12, 'rgba(255,243,214,0.75)', 'right');

  // Stage banner.
  if (world.stageBannerT > 0) {
    const a = Math.min(1, world.stageBannerT / 0.6);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(43,22,8,0.6)';
    roundRect(ctx, VIEW_W / 2 - 220, 118, 440, 58, 10);
    ctx.fill();
    text(ctx, `STAGE ${world.stageIndex + 1}`, VIEW_W / 2, 138, 13, '#f7cf8a');
    text(ctx, world.stage.name.toUpperCase(), VIEW_W / 2, 160, 21, COLORS.cream);
    ctx.globalAlpha = 1;
  }

  // Early-run control hints.
  if (world.metres < 40 && state.screen === 'playing') {
    ctx.fillStyle = 'rgba(43,22,8,0.55)';
    roundRect(ctx, VIEW_W / 2 - 330, VIEW_H - 52, 660, 36, 9);
    ctx.fill();
    text(ctx, 'SPACE / CLICK — jump (twice to flap) · ↓ — duck & hide in haystacks · ←/→ — pace', VIEW_W / 2, VIEW_H - 33, 14.5, COLORS.cream);
  }

  // Danger vignette when Gruff is on the tail feathers.
  if (world.farmer.gap < GAP_MIN_DANGER && world.caughtT <= 0) {
    const pulse = 0.16 + Math.sin(state.time * 8) * 0.07;
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    grad.addColorStop(0, 'rgba(190,30,10,0)');
    grad.addColorStop(1, `rgba(190,30,10,${pulse})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ---------------------------------------------------------------- screens

export function drawTitleScreen(ctx, state) {
  const { world, time } = state;
  drawBackground(ctx, world, time);
  drawObstacles(ctx, world, time, false);
  drawFarmer(ctx, world, time);
  // The hero stands clear of the text block, beside the right-hand barn.
  ctx.save();
  ctx.translate(330, 0);
  drawTurkey(ctx, world, time);
  ctx.restore();
  state.particles.draw(ctx);

  // Scrim for legibility.
  ctx.fillStyle = 'rgba(43,18,4,0.28)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  shadowText(ctx, 'GOBBLE DASH', VIEW_W / 2, 102, 74, '#ffb347');
  shadowText(ctx, 'The Great Turkey Escape', VIEW_W / 2, 154, 27, COLORS.cream);
  text(ctx, 'Thanksgiving is coming. Farmer Gruff has the oven hot and the carving knife sharp —', VIEW_W / 2, 206, 17, COLORS.cream);
  text(ctx, 'so Gobble the turkey is making a run for the Freedom Forest, 1000 m away.', VIEW_W / 2, 230, 17, COLORS.cream);

  const pulse = 0.72 + Math.sin(time * 4.2) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.ink;
  roundRect(ctx, VIEW_W / 2 - 208, 262, 416, 52, 12);
  ctx.fill();
  text(ctx, 'PRESS SPACE OR CLICK TO RUN!', VIEW_W / 2, 289, 21, '#ffd94a');
  ctx.globalAlpha = 1;

  text(ctx, 'Jump the ovens · duck the knives · grab corn · hide in haystacks', VIEW_W / 2, 344, 16, COLORS.cream);
  text(ctx, 'Arrows / WASD / mouse — P pause · M mute · R restart', VIEW_W / 2, 370, 14, 'rgba(255,243,214,0.85)');
  if (state.best > 0) text(ctx, `Best score so far: ${Math.floor(state.best)}`, VIEW_W / 2, 500, 15, '#f7cf8a');
}

export function drawCaughtScreen(ctx, state) {
  const { world } = state;
  // A dim kitchen backdrop.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#33241a';
  for (let x = 0; x < VIEW_W; x += 64) ctx.fillRect(x, 0, 2, 300);
  for (let y = 0; y < 300; y += 64) ctx.fillRect(0, y, VIEW_W, 2);
  ctx.fillStyle = '#1c130c';
  ctx.fillRect(0, 300, VIEW_W, VIEW_H - 300);

  // Gobble sits (unharmed, furious) in a roasting pan on the table.
  ctx.fillStyle = '#565b66';
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, 356, 168, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#767c88';
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, 348, 168, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(VIEW_W / 2, 356);
  ctx.fillStyle = COLORS.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -34, 62, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.turkeyLight;
  ctx.beginPath();
  ctx.ellipse(8, -26, 40, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-52, -52);
    ctx.rotate(-2.1 + i * 0.3);
    ctx.fillStyle = i % 2 === 0 ? COLORS.turkeyDark : '#a8743c';
    ctx.beginPath();
    ctx.ellipse(-22, 0, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = COLORS.turkeyBlue;
  ctx.beginPath();
  ctx.arc(52, -66, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.turkeyRed;
  ctx.beginPath();
  ctx.ellipse(58, -50, 6, 11, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath();
  ctx.moveTo(66, -68);
  ctx.lineTo(84, -63);
  ctx.lineTo(66, -58);
  ctx.closePath();
  ctx.fill();
  // Crossed, dizzy eyes.
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.4;
  for (const ex of [48, 60]) {
    ctx.beginPath();
    ctx.moveTo(ex - 4, -74);
    ctx.lineTo(ex + 4, -66);
    ctx.moveTo(ex + 4, -74);
    ctx.lineTo(ex - 4, -66);
    ctx.stroke();
  }
  ctx.restore();

  shadowText(ctx, 'CAUGHT!', VIEW_W / 2, 96, 62, '#ff7b4d');
  text(ctx, `Farmer Gruff got his turkey at ${Math.floor(world.metres)} m — so close to the trees.`, VIEW_W / 2, 148, 18, COLORS.cream);
  text(ctx, `Score ${Math.floor(world.score)} · Best ${Math.floor(state.best)}`, VIEW_W / 2, 452, 20, '#f7cf8a');
  const pulse = 0.72 + Math.sin(state.time * 4.2) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 492, 18, '#ffd94a');
  ctx.globalAlpha = 1;
}

export function drawEscapedScreen(ctx, state) {
  const { world, time } = state;
  // Deep forest greens with light shafts.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#7fae4f');
  grad.addColorStop(1, '#3d6125');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 9; i++) {
    const tx = 40 + i * 112;
    ctx.fillStyle = '#4c3016';
    ctx.fillRect(tx - 7, 190, 14, 260);
    ctx.fillStyle = i % 2 ? '#2e5423' : '#38662c';
    ctx.beginPath();
    ctx.arc(tx, 168, 62, 0, Math.PI * 2);
    ctx.arc(tx - 34, 206, 42, 0, Math.PI * 2);
    ctx.arc(tx + 34, 206, 42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,180,0.13)';
  for (const sx of [220, 470, 700]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 60, 0);
    ctx.lineTo(sx + 130, VIEW_H);
    ctx.lineTo(sx + 30, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2e4d1e';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

  // Gobble celebrates mid-clearing, wings up, in a gap between trunks.
  ctx.save();
  ctx.translate(544, GROUND_Y + Math.sin(time * 5) * -4);
  ctx.fillStyle = COLORS.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -36, 34, 25, -0.1, 0, Math.PI * 2);
  ctx.fill();
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-25, -42);
    ctx.rotate(-2.2 + i * 0.3);
    ctx.fillStyle = i % 2 === 0 ? COLORS.turkeyDark : '#a8743c';
    ctx.beginPath();
    ctx.ellipse(-22, 0, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc3';
    ctx.beginPath();
    ctx.ellipse(-42, 0, 6, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = COLORS.turkeyDark;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-14, -46);
  ctx.lineTo(-34, -74);
  ctx.moveTo(16, -48);
  ctx.lineTo(34, -76);
  ctx.stroke();
  ctx.strokeStyle = COLORS.turkeyBlue;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(22, -44);
  ctx.quadraticCurveTo(36, -52, 40, -54);
  ctx.stroke();
  ctx.fillStyle = COLORS.turkeyBlue;
  ctx.beginPath();
  ctx.arc(43, -58, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.turkeyRed;
  ctx.beginPath();
  ctx.ellipse(47, -49, 4.5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a03c';
  ctx.beginPath();
  ctx.moveTo(52, -60);
  ctx.lineTo(66, -57);
  ctx.lineTo(52, -53);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(45, -61, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(46.5, -61, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  state.particles.draw(ctx);
  shadowText(ctx, 'ESCAPED!', VIEW_W / 2, 84, 62, '#ffe066');
  text(ctx, 'Gobble reached the Freedom Forest — no Thanksgiving table this year!', VIEW_W / 2, 132, 18, COLORS.cream);
  text(ctx, `Score ${Math.floor(world.score)} · Best ${Math.floor(state.best)}`, VIEW_W / 2, 470, 20, '#ffe9a8');
  const pulse = 0.72 + Math.sin(time * 4.2) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 504, 18, '#ffe066');
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- frame

export function drawScene(ctx, state) {
  const { world } = state;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'caught') {
    drawCaughtScreen(ctx, state);
    return;
  }
  if (state.screen === 'escaped') {
    drawEscapedScreen(ctx, state);
    return;
  }
  if (state.screen === 'title') {
    drawTitleScreen(ctx, state);
    return;
  }
  drawBackground(ctx, world, state.time);
  drawObstacles(ctx, world, state.time, false);
  drawFarmer(ctx, world, state.time);
  drawPickups(ctx, world, state.time);
  drawTurkey(ctx, world, state.time);
  drawObstacles(ctx, world, state.time, true); // haystacks occlude the turkey hiding in them
  state.particles.draw(ctx);
  drawHud(ctx, world, state);

  // Floating score popups.
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / 0.9);
    text(ctx, p.text, p.x, p.y - p.t * 42, 16, p.color);
  }
  ctx.globalAlpha = 1;

  if (world.caughtT > 0) {
    ctx.fillStyle = 'rgba(43,18,4,0.35)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    shadowText(ctx, 'CAUGHT!', VIEW_W / 2, 218, 54, '#ff7b4d');
    text(ctx, world.lives === 1 ? 'One life left — run!' : `${world.lives} lives left — run!`, VIEW_W / 2, 262, 19, COLORS.cream);
  }
  if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(43,18,4,0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    shadowText(ctx, 'PAUSED', VIEW_W / 2, 240, 48, COLORS.cream);
    text(ctx, 'Press P to keep running', VIEW_W / 2, 286, 17, COLORS.cream);
  }
}
