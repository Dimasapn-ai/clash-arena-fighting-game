// fighters.js — the two original Clash Arena combatants and their move tables.
// Kobalt fights in crimson (Player 1, left side), Zara in cobalt blue (Player 2,
// right side). Every number that decides a bout lives in this file: walk speed,
// jump strength, and for each attack its reach in pixels, damage, how long the
// move stays out, how long the attacker needs to recover, and the meter it
// builds or spends.

export const ARENA = {
  width: 960,
  height: 420,
  floorY: 348, // y of the rooftop surface the fighters stand on
  minX: 46,
  maxX: 914,
};

export const MOVES = {
  punch:   { reach: 58, damage: 6,  active: 7,  recover: 9,  meterGain: 8,  meterCost: 0 },
  kick:    { reach: 82, damage: 9,  active: 9,  recover: 15, meterGain: 10, meterCost: 0 },
  special: { reach: 108, damage: 16, active: 11, recover: 24, meterGain: 0,  meterCost: 50 },
};

export function makeFighter(spec) {
  return {
    name: spec.name,
    x: spec.startX,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing: spec.facing, // 1 = looking right, -1 = looking left
    hp: 100,
    meter: 0,
    wins: 0,
    state: "idle", // idle | punch | kick | special | hit | ko
    stateFrames: 0,
    attackLanded: false,
    blocking: false,
    crouching: false,
    body: spec.body,
    trim: spec.trim,
    skin: spec.skin,
    hair: spec.hair,
  };
}

export function kobalt() {
  return makeFighter({
    name: "KOBALT",
    startX: 300,
    facing: 1,
    body: "#d7263d",
    trim: "#7f1220",
    skin: "#f2b98a",
    hair: "#241a12",
  });
}

export function zara() {
  return makeFighter({
    name: "ZARA",
    startX: 660,
    facing: -1,
    body: "#2657d6",
    trim: "#122c74",
    skin: "#c98a5e",
    hair: "#101828",
  });
}

// A fighter is grounded when standing exactly on the rooftop surface.
export function onGround(f) {
  return f.y >= ARENA.floorY;
}
