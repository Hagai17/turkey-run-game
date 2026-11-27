// Gobble Dash — the shell. It owns the canvas, the screen state machine
// (title → playing → caught/escaped, with pause), the frame loop, and
// the wiring between the world simulation, the synthesized sound bank
// and the renderer. The game itself lives in world.js and render.js.

import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Particles } from './particles.js';
import { World } from './world.js';
import { drawScene } from './render.js';
import { readShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const particles = new Particles();
const world = new World(particles);
const sound = new SoundBank();
const input = new Input(canvas);

const state = {
  screen: 'title',
  world,
  particles,
  time: 0,
  best: 0,
  muted: false,
  popups: [],
  endDelay: 0,
  endScreen: null,
  gobbleT: 6,
};

const shot = readShotParams();
if (shot) applyShot(state, shot);

function announce(message) {
  if (status) status.textContent = message;
}

function startRun() {
  world.reset();
  state.popups.length = 0;
  state.screen = 'playing';
  state.endDelay = 0;
  state.endScreen = null;
  state.gobbleT = 5;
  sound.unlock();
  sound.startMusic();
  sound.gobble();
  announce('The run begins. Gobble is fleeing Farmer Gruff.');
}

function finishRun(screen) {
  state.best = Math.max(state.best, Math.floor(world.score));
  state.screen = screen;
  sound.stopMusic();
  if (screen === 'escaped') {
    sound.escapeFanfare();
    announce(`Escaped! Gobble reached the Freedom Forest with a score of ${Math.floor(world.score)}.`);
  } else {
    announce(`Caught at ${Math.floor(world.metres)} metres with a score of ${Math.floor(world.score)}.`);
  }
}

function addPopup(x, y, text, color) {
  state.popups.push({ x, y, text, color, t: 0 });
}

function drainEvents() {
  for (const ev of world.events) {
    switch (ev.type) {
      case 'jump':
        sound.jump();
        break;
      case 'flap':
        sound.flap();
        break;
      case 'corn':
        sound.corn(false);
        addPopup(ev.x, ev.y - 26, '+50', '#ffd94a');
        break;
      case 'goldenCorn':
        sound.corn(true);
        addPopup(ev.x, ev.y - 26, '+250', '#ffe066');
        break;
      case 'nearMiss':
        sound.nearMiss();
        addPopup(ev.x + 20, ev.y - 12, '+15', '#fff3d6');
        break;
      case 'hit':
        sound.hit();
        sound.gobble();
        break;
      case 'splash':
        sound.nearMiss();
        break;
      case 'whistle':
        sound.farmerWhistle();
        break;
      case 'knifeThrow':
        sound.knifeThrow();
        break;
      case 'lunge':
        sound.gobble(); // an alarmed squawk as Gruff makes his burst
        break;
      case 'stage':
        sound.stageJingle();
        break;
      case 'caught':
        sound.caughtSting();
        state.best = Math.max(state.best, Math.floor(world.score));
        break;
      case 'gameover':
        state.endDelay = 1.05;
        state.endScreen = 'caught';
        break;
      case 'escaped':
        state.endDelay = 0.85;
        state.endScreen = 'escaped';
        break;
      default:
        break;
    }
  }
  world.events.length = 0;
}

let lastStamp = performance.now();

function frame(now) {
  const dt = Math.min(0.033, (now - lastStamp) / 1000);
  lastStamp = now;
  state.time += dt;

  if (input.muteEdge) {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
  }

  if (state.screen === 'title') {
    // The hero trots in place behind the title while leaves drift.
    world.turkey.runPhase += dt * 7;
    particles.update(dt);
    if (input.pressEdge) startRun();
  } else if (state.screen === 'playing') {
    if (input.pauseEdge) {
      state.screen = 'paused';
    } else {
      if (!shot) world.update(dt, input);
      drainEvents();
      state.best = Math.max(state.best, Math.floor(world.score));
      state.gobbleT -= dt;
      if (state.gobbleT <= 0) {
        state.gobbleT = 6 + Math.random() * 8;
        sound.gobble();
      }
      if (state.endDelay > 0) {
        state.endDelay -= dt;
        if (state.endDelay <= 0 && state.endScreen) finishRun(state.endScreen);
      }
    }
  } else if (state.screen === 'paused') {
    if (input.pauseEdge || input.pressEdge) state.screen = 'playing';
  } else if (state.screen === 'caught' || state.screen === 'escaped') {
    particles.update(dt);
    if (state.screen === 'escaped' && Math.random() < dt * 1.6) {
      particles.leaves(200 + Math.random() * 560, 120, 3);
    }
    if (input.restartEdge || input.pressEdge) startRun();
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    state.popups[i].t += dt;
    if (state.popups[i].t > 0.9) state.popups.splice(i, 1);
  }

  drawScene(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

canvas.focus();
requestAnimationFrame(frame);
