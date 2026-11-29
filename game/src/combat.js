// combat.js — how an attack connects. An attack is live during its active
// frames; it lands when the attacker's fist/foot point, projected `reach`
// pixels in the facing direction, reaches the defender's body box and the two
// are on roughly the same height. Blocking (holding the block/crouch key while
// grounded) halves the damage and stops the knockback flinch.

import { MOVES } from "./fighters.js";

const BODY_HALF_WIDTH = 24;
const BODY_HEIGHT = 118;

// Returns a hit description when `moveName` from attacker connects with
// defender this frame, or null when it whiffs.
export function strikeResult(attacker, defender, moveName) {
  const move = MOVES[moveName];
  const tipX = attacker.x + attacker.facing * move.reach;
  const nearEdge = defender.x - BODY_HALF_WIDTH;
  const farEdge = defender.x + BODY_HALF_WIDTH;
  const inRange = attacker.facing === 1 ? tipX >= nearEdge && attacker.x < farEdge : tipX <= farEdge && attacker.x > nearEdge;
  const heightsOverlap = Math.abs(attacker.y - defender.y) < BODY_HEIGHT;
  if (!inRange || !heightsOverlap) return null;
  const blocked = defender.blocking;
  return {
    move: moveName,
    damage: blocked ? Math.ceil(move.damage / 2) : move.damage,
    blocked,
    x: defender.x - defender.facing * 6,
    y: defender.y - 78,
  };
}

// Applies a confirmed hit: health, meter for both sides, flinch state and a
// small pushback so fighters do not overlap after a clean connection.
export function applyHit(attacker, defender, hit) {
  defender.hp = Math.max(0, defender.hp - hit.damage);
  attacker.meter = Math.min(100, attacker.meter + MOVES[hit.move].meterGain);
  defender.meter = Math.min(100, defender.meter + 4);
  if (!hit.blocked) {
    defender.state = defender.hp <= 0 ? "ko" : "hit";
    defender.stateFrames = defender.hp <= 0 ? 999 : 10;
    defender.x += attacker.facing * 10;
  }
}
