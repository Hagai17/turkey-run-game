// Gobble Dash — tuning constants and the autumn palette.
// Everything the other files need to agree on lives here: canvas size,
// ground line, run distances, speeds, and the stage table that takes the
// chase from the farmyard, past the kitchen, to the forest fence.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452; // y of the dirt path the runners stand on

export const GOAL_METRES = 1000; // reach this and the turkey is free
export const START_LIVES = 3;

export const TURKEY_X = 330; // the turkey's fixed screen x; the world scrolls
export const GRAVITY = 2400; // px per second squared
export const JUMP_VELOCITY = 880;
export const FLAP_VELOCITY = 700; // the mid-air second jump (a wing flap)
export const RUN_METRES_PER_PIXEL = 0.055;

// The farmer's gap is measured in pixels of screen space behind the turkey.
// When it reaches zero he has the turkey by the tail feathers.
export const GAP_START = 300;
export const GAP_MAX = 430;
export const GAP_MIN_DANGER = 120; // below this the screen edges pulse red

// Three stages of the escape. Each raises the scroll speed, the farmer's
// pace and the density of hazards, and changes the scenery tint.
export const STAGES = [
  {
    name: 'The Farmyard',
    until: 340,
    scrollSpeed: 300,
    farmerPace: 0.94,
    spawnEvery: [0.95, 1.5],
    knives: false,
    sky: ['#ffd9a0', '#ff9d5c'],
    hill: '#c96f3b',
    field: '#a8562f',
  },
  {
    name: 'Past the Kitchen',
    until: 700,
    scrollSpeed: 345,
    farmerPace: 1.0,
    spawnEvery: [0.8, 1.3],
    knives: true,
    sky: ['#ffc98f', '#f9834f'],
    hill: '#b85c33',
    field: '#96482a',
  },
  {
    name: 'The Final Fence Run',
    until: GOAL_METRES,
    scrollSpeed: 395,
    farmerPace: 1.07,
    spawnEvery: [0.68, 1.1],
    knives: true,
    sky: ['#ffb877', '#ef7142'],
    hill: '#a34e2d',
    field: '#86401f',
  },
];

export function stageAt(metres) {
  for (let i = 0; i < STAGES.length; i++) {
    if (metres < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}

export const COLORS = {
  dirt: '#7a4a21',
  dirtDark: '#633a18',
  grass: '#5d7d2a',
  grassDark: '#47631f',
  fence: '#8a5a2b',
  barnRed: '#a52a1e',
  barnRoof: '#6e3b22',
  cream: '#fff3d6',
  ink: '#2b1608',
  gold: '#f7b731',
  cornYellow: '#ffd94a',
  cornGreen: '#7fae3f',
  turkeyBody: '#8a5a33',
  turkeyDark: '#6e4525',
  turkeyLight: '#c89b62',
  turkeyRed: '#c22f21',
  turkeyBlue: '#31517d',
  farmerShirt: '#b8452c',
  farmerSkin: '#e8b08a',
  farmerHat: '#d9a441',
  ovenBody: '#3d3d46',
  ovenGlow: '#ff7b2f',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a3a1e',
};
