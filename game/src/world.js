// Gobble Dash — the simulation: the turkey's run, the farmer's chase,
// and everything that scrolls toward them. Rendering and sound live in
// other files; this one only moves numbers and reports events (a corn
// grabbed, a stumble, a catch) for the shell to react to.

import {
  GROUND_Y, GOAL_METRES, START_LIVES, TURKEY_X, GRAVITY, JUMP_VELOCITY,
  FLAP_VELOCITY, RUN_METRES_PER_PIXEL, GAP_START, GAP_MAX, STAGES, stageAt,
} from './config.js';

const OBSTACLE_KINDS = ['oven', 'bale', 'haystack', 'puddle'];

export class World {
  constructor(particles) {
    this.particles = particles;
    this.events = [];
    this.reset();
  }

  reset() {
    this.turkey = {
      feetY: GROUND_Y,
      vy: 0,
      grounded: true,
      jumps: 0,
      jumpCutDone: false,
      ducking: false,
      hidden: false,
      invulnT: 0,
      stumbleT: 0,
      runPhase: 0,
    };
    this.farmer = { gap: GAP_START, state: 'chase', searchT: 0, windupT: 0, throwT: 2.6, runPhase: 0, lungeT: 0, lungeCd: 5 };
    this.obstacles = [];
    this.pickups = [];
    this.metres = 0;
    this.score = 0;
    this.lives = START_LIVES;
    this.stageIndex = 0;
    this.stageBannerT = 0;
    this.spawnT = 1.1;
    this.cornT = 0.8;
    this.dustT = 0;
    this.boostT = 0;
    this.caughtT = 0; // >0 while the caught pause plays out
    this.over = false;
    this.escaped = false;
    this.events.length = 0;
    this.particles.clear();
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  get scrollSpeed() {
    let speed = this.stage.scrollSpeed;
    if (this.turkey.stumbleT > 0) speed *= 0.55;
    if (this.boostT > 0) speed *= 1.18;
    return speed;
  }

  turkeyBox() {
    const t = this.turkey;
    const h = t.ducking && t.grounded ? 40 : 64;
    return { x: TURKEY_X - 24, y: t.feetY - h, w: 56, h };
  }

  farmerX() {
    return TURKEY_X - this.farmer.gap;
  }

  update(dt, input) {
    if (this.over) return;
    if (this.caughtT > 0) {
      this.caughtT -= dt;
      this.particles.update(dt);
      return;
    }
    const stage = this.stage;

    // --- turkey vertical movement -------------------------------------
    const t = this.turkey;
    t.ducking = input.duck && t.grounded;
    if (input.jumpEdge) {
      if (t.grounded) {
        t.vy = -JUMP_VELOCITY;
        t.grounded = false;
        t.jumps = 1;
        t.jumpCutDone = false;
        this.events.push({ type: 'jump' });
      } else if (t.jumps < 2) {
        t.vy = -FLAP_VELOCITY;
        t.jumps = 2;
        this.particles.feathers(TURKEY_X, t.feetY - 30, 4);
        this.events.push({ type: 'flap' });
      }
    }
    if (!input.jumpHeld && !t.grounded && t.vy < -260 && !t.jumpCutDone) {
      t.vy *= 0.45; // let go early, hop stays short
      t.jumpCutDone = true;
    }
    if (!t.grounded) {
      let g = GRAVITY;
      if (input.duck) g *= 2.1; // slam down fast
      t.vy += g * dt;
      // Mouse steering: while the pointer is held, glide toward its height.
      const steerY = input.pointerSteer();
      if (steerY > 0) {
        const target = Math.max(-460, Math.min(640, (steerY - (t.feetY - 40)) * 5));
        t.vy += (target - t.vy) * Math.min(1, dt * 7);
      }
      t.feetY += t.vy * dt;
      if (t.feetY >= GROUND_Y) {
        t.feetY = GROUND_Y;
        t.vy = 0;
        t.grounded = true;
        t.jumps = 0;
        for (let i = 0; i < 4; i++) this.particles.dust(TURKEY_X - 14, GROUND_Y);
      }
    }
    t.runPhase += dt * (t.grounded ? this.scrollSpeed / 26 : 4);
    if (t.invulnT > 0) t.invulnT -= dt;
    if (t.stumbleT > 0) t.stumbleT -= dt;
    if (this.boostT > 0) this.boostT -= dt;

    // --- horizontal pace: lean forward to sprint, back to brake --------
    let paceMul = 1;
    if (input.right) paceMul = 1.22;
    if (input.left) paceMul = 0.8;
    if (t.ducking) paceMul = 0.86;
    const dx = this.scrollSpeed * paceMul * dt;
    this.metres += dx * RUN_METRES_PER_PIXEL;
    this.score += dx * RUN_METRES_PER_PIXEL;

    // --- farmer ---------------------------------------------------------
    const f = this.farmer;
    f.runPhase += dt * 11;
    let gapRate = (1 - stage.farmerPace) * 55;
    if (input.right) gapRate += 30;
    if (input.left) gapRate -= 34;
    if (t.ducking) gapRate -= 12;
    if (t.hidden) {
      gapRate += 60;
      f.state = 'search';
      f.searchT = 0.9;
    } else if (f.searchT > 0) {
      f.searchT -= dt;
      gapRate += 26; // he is still peering around, losing ground
      if (f.searchT <= 0) f.state = 'chase';
    }
    // In the final stage Gruff lunges: a short, telegraphed burst of speed
    // that punishes a turkey cruising on autopilot near the fence.
    if (this.stageIndex === 2 && !t.hidden && f.searchT <= 0) {
      if (f.lungeT > 0) {
        f.lungeT -= dt;
        gapRate -= 62;
      } else {
        f.lungeCd -= dt;
        if (f.lungeCd <= 0) {
          f.lungeT = 0.75;
          f.lungeCd = 5.5 + Math.random() * 4;
          this.events.push({ type: 'lunge' });
        }
      }
    }
    f.gap = Math.max(0, Math.min(GAP_MAX, f.gap + gapRate * dt));

    // The farmer throws carving knives in the later stages.
    if (stage.knives && !t.hidden) {
      f.throwT -= dt;
      if (f.throwT < 0.45 && f.windupT <= 0 && f.throwT > 0) {
        f.windupT = 0.45;
        this.events.push({ type: 'whistle' });
      }
      if (f.throwT <= 0) {
        f.throwT = 2.1 + Math.random() * 1.7;
        const high = Math.random() < 0.55;
        this.obstacles.push({
          kind: 'knife',
          x: this.farmerX() + 26,
          y: high ? GROUND_Y - 122 : GROUND_Y - 54,
          w: 44,
          h: 16,
          spin: 0,
          scored: false,
        });
        this.events.push({ type: 'knifeThrow' });
      }
    }
    if (f.windupT > 0) f.windupT -= dt;

    // --- spawning --------------------------------------------------------
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      const [lo, hi] = stage.spawnEvery;
      this.spawnT = lo + Math.random() * (hi - lo);
      this.spawnObstacle();
    }
    this.cornT -= dt;
    if (this.cornT <= 0) {
      this.cornT = 1.4 + Math.random() * 2.2;
      this.spawnCorn();
    }

    // --- move and collide -------------------------------------------------
    const worldDx = this.scrollSpeed * dt;
    this.moveObstacles(worldDx, dt);
    this.movePickups(worldDx);

    // --- running dust ------------------------------------------------------
    this.dustT -= dt;
    if (t.grounded && this.dustT <= 0) {
      this.dustT = 0.07;
      this.particles.dust(TURKEY_X - 22, GROUND_Y - 2);
    }
    this.particles.update(dt);

    // --- stage changes and the finish --------------------------------------
    const nextStage = stageAt(this.metres);
    if (nextStage !== this.stageIndex) {
      this.stageIndex = nextStage;
      this.stageBannerT = 2.4;
      this.events.push({ type: 'stage', index: nextStage });
    }
    if (this.stageBannerT > 0) this.stageBannerT -= dt;

    if (f.gap <= 0) this.onCaught();
    if (this.metres >= GOAL_METRES && !this.over) {
      this.over = true;
      this.escaped = true;
      this.particles.leaves(TURKEY_X + 120, GROUND_Y - 140, 26);
      this.events.push({ type: 'escaped' });
    }
  }

  spawnObstacle() {
    let kind = OBSTACLE_KINDS[Math.floor(Math.random() * OBSTACLE_KINDS.length)];
    if (this.metres < 60 && kind === 'haystack') kind = 'bale'; // gentle opening
    const dims = {
      oven: { w: 66, h: 56 },
      bale: { w: 58, h: 48 },
      haystack: { w: 96, h: 100 },
      puddle: { w: 76, h: 10 },
    }[kind];
    this.obstacles.push({ kind, x: 1020, w: dims.w, h: dims.h, scored: false, wet: false });
  }

  spawnCorn() {
    const golden = Math.random() < 0.14;
    const inAir = Math.random() < 0.45;
    const count = golden ? 1 : 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      this.pickups.push({
        kind: 'corn',
        x: 1020 + i * 44,
        y: inAir ? GROUND_Y - 128 - Math.sin(i * 0.9) * 14 : GROUND_Y - 42,
        golden,
        bob: Math.random() * Math.PI * 2,
      });
    }
  }

  moveObstacles(worldDx, dt) {
    const box = this.turkeyBox();
    const t = this.turkey;
    t.hidden = false;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (o.kind === 'knife') {
        o.x -= (this.scrollSpeed * 0.5 + 300) * dt;
        o.spin += dt * 14;
      } else {
        o.x -= worldDx;
      }
      if (o.x + o.w < -80) {
        this.obstacles.splice(i, 1);
        continue;
      }
      const oBox = o.kind === 'knife'
        ? { x: o.x, y: o.y - o.h / 2, w: o.w, h: o.h }
        : { x: o.x, y: GROUND_Y - o.h, w: o.w, h: o.h };
      const overlap = box.x < oBox.x + oBox.w && box.x + box.w > oBox.x
        && box.y < oBox.y + oBox.h && box.y + box.h > oBox.y;

      if (o.kind === 'haystack') {
        if (overlap && t.ducking && t.grounded) {
          t.hidden = true;
        } else if (overlap && !t.hidden) {
          this.stumble(o, i);
        }
        continue;
      }
      if (o.kind === 'puddle') {
        if (overlap && t.grounded) {
          this.farmer.gap = Math.max(0, this.farmer.gap - 26 * dt);
          if (!o.wet) {
            o.wet = true;
            this.events.push({ type: 'splash' });
          }
        }
        continue;
      }
      if (overlap) {
        this.stumble(o, i);
        continue;
      }
      if (!o.scored && o.x + o.w < box.x) {
        o.scored = true;
        this.score += 15;
        this.events.push({ type: 'nearMiss', x: o.x, y: oBox.y });
      }
    }
  }

  movePickups(worldDx) {
    const box = this.turkeyBox();
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.x -= worldDx;
      p.bob += 0.12;
      if (p.x < -40) {
        this.pickups.splice(i, 1);
        continue;
      }
      const pBox = { x: p.x - 13, y: p.y - 16, w: 26, h: 32 };
      const overlap = box.x < pBox.x + pBox.w && box.x + box.w > pBox.x
        && box.y < pBox.y + pBox.h && box.y + box.h > pBox.y;
      if (overlap) {
        this.pickups.splice(i, 1);
        this.score += p.golden ? 250 : 50;
        this.farmer.gap = Math.min(GAP_MAX, this.farmer.gap + 9);
        this.boostT = 0.65;
        this.particles.sparkle(p.x, p.y, p.golden);
        this.particles.crumbs(p.x, p.y);
        this.events.push({ type: p.golden ? 'goldenCorn' : 'corn', x: p.x, y: p.y });
      }
    }
  }

  stumble(obstacle, index) {
    if (this.turkey.invulnT > 0) return;
    this.obstacles.splice(index, 1);
    const t = this.turkey;
    t.invulnT = 1.25;
    t.stumbleT = 0.55;
    this.farmer.gap = Math.max(0, this.farmer.gap - 88);
    this.particles.feathers(TURKEY_X + 6, t.feetY - 34, 12);
    this.events.push({ type: 'hit' });
    if (this.farmer.gap <= 0) this.onCaught();
  }

  onCaught() {
    if (this.caughtT > 0 || this.over) return;
    this.lives -= 1;
    this.events.push({ type: 'caught', livesLeft: this.lives });
    if (this.lives <= 0) {
      this.over = true;
      this.events.push({ type: 'gameover' });
    } else {
      this.caughtT = 1.5;
      this.farmer.gap = GAP_START;
      this.turkey.invulnT = 2.2;
      this.obstacles = this.obstacles.filter((o) => o.x > TURKEY_X + 260 || o.kind === 'knife');
    }
  }
}
