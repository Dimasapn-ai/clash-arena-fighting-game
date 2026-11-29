// shots.js — the three deterministic screenshot scenes (?shot=start|play|end).
// Each scene drives the real match object into a staged moment so the shipped
// screenshots are genuine renders of this game's own code, never composites.

export function stageShotScene(name, match) {
  match.resetMatch();
  if (name === "play") {
    match.beginRound();
    match.p1.x = 372;
    match.p2.x = 478;
    match.p1.hp = 64;
    match.p2.hp = 51;
    match.p1.meter = 72;
    match.p2.meter = 30;
    match.p1.state = "kick";
    match.p1.stateFrames = 13;
    match.sparks.push(
      { x: 500, y: 262, vx: 2, vy: -2, life: 18, color: "#ffffff" },
      { x: 508, y: 272, vx: -2, vy: -1, life: 18, color: "#ffd23f" },
      { x: 494, y: 278, vx: 1, vy: -3, life: 18, color: "#ffffff" },
    );
    match.banner = "ROUND 1 — FIGHT!";
    match.timeLeft = 41;
  } else if (name === "end") {
    match.beginRound();
    match.p1.x = 352;
    match.p2.x = 486;
    match.p2.hp = 0;
    match.p2.state = "ko";
    match.p1.hp = 33;
    match.p1.wins = 2;
    match.p2.wins = 1;
    match.p1.meter = 84;
    match.banner = "K.O.! KOBALT WINS THE MATCH!";
    match.matchOver = true;
    match.fighting = false;
    match.timeLeft = 19;
  } else {
    match.banner = "CLASH ARENA — PRESS ENTER TO FIGHT";
  }
  match.syncHud();
}
