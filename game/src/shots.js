// Gobble Dash — screenshot setups. The maker's shots.json drives a
// headless browser at game/index.html?shot=<name>&seed=1; each name
// composes one real frame of the game (title, mid-run, caught, escaped)
// from the game's own state, so the screenshots are honest renders of
// the code, never edited or borrowed.

import { GROUND_Y, stageAt } from './config.js';

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return { name: shot, seed: Number(params.get('seed') ?? 1) || 1 };
}

export function applyShot(state, { name }) {
  const world = state.world;
  if (name === 'start') {
    state.screen = 'title';
    return;
  }
  if (name === 'play') {
    state.screen = 'playing';
    world.metres = 432;
    world.stageIndex = stageAt(world.metres);
    world.score = 1285;
    world.lives = 2;
    world.farmer.gap = 168;
    world.spawnT = 90;
    world.cornT = 90;
    // Gobble mid-leap over an oven, a knife whistling past, corn ahead.
    world.turkey.feetY = GROUND_Y - 96;
    world.turkey.grounded = false;
    world.turkey.jumps = 1;
    world.turkey.vy = -60;
    world.obstacles.push(
      { kind: 'oven', x: 268, w: 66, h: 56, scored: false },
      { kind: 'knife', x: 668, y: GROUND_Y - 128, w: 44, h: 16, spin: 2.2, scored: false },
      { kind: 'bale', x: 806, w: 58, h: 48, scored: false },
      { kind: 'haystack', x: 1050, w: 96, h: 100, scored: false },
    );
    world.pickups.push(
      { kind: 'corn', x: 520, y: GROUND_Y - 150, golden: false, bob: 0.4 },
      { kind: 'corn', x: 566, y: GROUND_Y - 164, golden: false, bob: 1.2 },
      { kind: 'corn', x: 612, y: GROUND_Y - 150, golden: true, bob: 2.1 },
    );
    return;
  }
  if (name === 'end') {
    state.screen = 'caught';
    world.metres = 512;
    world.score = 1640;
    world.lives = 0;
    state.best = 1640;
    return;
  }
  if (name === 'escaped') {
    state.screen = 'escaped';
    world.metres = 1000;
    world.score = 2415;
    state.best = 2415;
    state.particles.leaves(590, 180, 22);
    return;
  }
  state.screen = 'title';
}
