// main.js — Clash Arena match engine and HUD wiring.
// A match is best of 3 rounds; each round lasts 60 seconds and ends early on a
// K.O. The fighter with more health when the clock dies wins the round. First
// to 2 round wins takes the match. Landing a hit freezes the action for a few
// frames (hitstop) and throws sparks, and builds the meter that pays for the
// special move.

import { ARENA, MOVES, kobalt, zara, onGround } from "./fighters.js";
import { strikeResult, applyHit } from "./combat.js";
import { P1_KEYS, P2_KEYS, createKeyboard } from "./input.js";
import { drawScene } from "./render.js";
import { stageShotScene } from "./shots.js";

const ROUND_SECONDS = 60;
const WINS_NEEDED = 2;
const WALK = 3.4;
const GRAVITY = 0.75;
const JUMP_VELOCITY = -13.5;

const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const els = {
  hp1: document.getElementById("hp1"),
  hp2: document.getElementById("hp2"),
  meter1: document.getElementById("meter1"),
  meter2: document.getElementById("meter2"),
  win1: document.getElementById("win1"),
  win2: document.getElementById("win2"),
  timer: document.getElementById("timer"),
  round: document.getElementById("round"),
  msg: document.getElementById("msg"),
};

const keyboard = createKeyboard();

export const match = {
  p1: kobalt(),
  p2: zara(),
  round: 1,
  timeLeft: ROUND_SECONDS,
  frame: 0,
  fighting: false,
  matchOver: false,
  banner: "CLASH ARENA — PRESS ENTER TO FIGHT",
  sparks: [],
  hitstop: 0,

  resetMatch() {
    this.p1 = kobalt();
    this.p2 = zara();
    this.round = 1;
    this.matchOver = false;
    this.fighting = false;
    this.sparks = [];
    this.hitstop = 0;
    this.timeLeft = ROUND_SECONDS;
    this.banner = "CLASH ARENA — PRESS ENTER TO FIGHT";
    this.syncHud();
  },

  beginRound() {
    const w1 = this.p1.wins;
    const w2 = this.p2.wins;
    this.p1 = kobalt();
    this.p2 = zara();
    this.p1.wins = w1;
    this.p2.wins = w2;
    this.timeLeft = ROUND_SECONDS;
    this.frame = 0;
    this.sparks = [];
    this.hitstop = 0;
    this.fighting = true;
    this.banner = `ROUND ${this.round} — FIGHT!`;
    this.syncHud();
  },

  syncHud() {
    els.hp1.style.width = `${this.p1.hp}%`;
    els.hp2.style.width = `${this.p2.hp}%`;
    els.meter1.style.width = `${this.p1.meter}%`;
    els.meter2.style.width = `${this.p2.meter}%`;
    els.win1.textContent = "★".repeat(this.p1.wins);
    els.win2.textContent = "★".repeat(this.p2.wins);
    els.timer.textContent = String(Math.max(0, Math.ceil(this.timeLeft)));
    els.round.textContent = this.matchOver ? "MATCH OVER" : `ROUND ${this.round}`;
    els.msg.textContent = this.banner;
  },
};

function startAttack(f, moveName) {
  const move = MOVES[moveName];
  if (f.meter < move.meterCost) return;
  f.meter -= move.meterCost;
  f.state = moveName;
  f.stateFrames = move.active + move.recover;
  f.attackLanded = false;
}

function stepFighter(f, foe, keys, pressed) {
  f.blocking = keyboard.held.has(keys.block) && onGround(f);
  f.crouching = f.blocking;

  if (f.state === "hit" || f.state === "ko") {
    // Flinching fighters cannot act; the state timer runs in stepMatch.
  } else if (f.state === "idle") {
    if (keyboard.held.has(keys.left)) { f.vx = -WALK; f.facing = -1; }
    else if (keyboard.held.has(keys.right)) { f.vx = WALK; f.facing = 1; }
    else f.vx = 0;
    if (pressed.has(keys.jump) && onGround(f)) f.vy = JUMP_VELOCITY;
    if (!f.blocking) {
      if (pressed.has(keys.punch)) startAttack(f, "punch");
      else if (pressed.has(keys.kick)) startAttack(f, "kick");
      else if (pressed.has(keys.special)) startAttack(f, "special");
    }
  } else {
    f.vx = 0;
    // Attack in progress: check the connecting frames once.
    const move = MOVES[f.state];
    const elapsed = move.active + move.recover - f.stateFrames;
    if (!f.attackLanded && elapsed < move.active) {
      const hit = strikeResult(f, foe, f.state);
      if (hit) {
        f.attackLanded = true;
        applyHit(f, foe, hit);
        match.hitstop = hit.blocked ? 2 : 5;
        for (let i = 0; i < 7; i++) {
          match.sparks.push({
            x: hit.x, y: hit.y,
            vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4,
            life: 14, color: i % 2 ? "#ffd23f" : "#ffffff",
          });
        }
      }
    }
  }

  // Physics: gravity, floor, stage walls, and never crossing the opponent.
  f.vy += GRAVITY;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= ARENA.floorY) { f.y = ARENA.floorY; f.vy = 0; }
  f.x = Math.max(ARENA.minX, Math.min(ARENA.maxX, f.x));
  if (Math.abs(f.x - foe.x) < 40 && Math.abs(f.y - foe.y) < 60) {
    f.x = foe.x + (f.x < foe.x ? -40 : 40);
  }
  // Face the opponent while idle on the ground.
  if (f.state === "idle" && onGround(f)) f.facing = foe.x >= f.x ? 1 : -1;
}

function endRound(winner, why) {
  match.fighting = false;
  if (winner) winner.wins += 1;
  const name = winner ? winner.name : "NOBODY";
  match.banner = winner && why === "ko" ? `K.O.! ${name} TAKES ROUND ${match.round}` : `${name} TAKES ROUND ${match.round} ON TIME`;
  if ((winner && winner.wins >= WINS_NEEDED)) {
    match.matchOver = true;
    match.banner = why === "ko" ? `K.O.! ${name} WINS THE MATCH!` : `${name} WINS THE MATCH ON TIME!`;
  } else if (winner) {
    match.round += 1;
    setTimeout(() => { if (!match.matchOver) match.beginRound(); }, 1600);
  }
  match.syncHud();
}

function stepMatch(pressed) {
  if (!match.fighting) return;
  if (match.hitstop > 0) { match.hitstop -= 1; return; }
  match.frame += 1;
  match.timeLeft = ROUND_SECONDS - match.frame / 60;
  stepFighter(match.p1, match.p2, P1_KEYS, pressed);
  stepFighter(match.p2, match.p1, P2_KEYS, pressed);
  for (const f of [match.p1, match.p2]) {
    if (f.stateFrames > 0) {
      f.stateFrames -= 1;
      if (f.stateFrames === 0 && f.state !== "ko") f.state = "idle";
    }
  }
  for (const s of match.sparks) { s.x += s.vx; s.y += s.vy; s.life -= 1; }
  match.sparks = match.sparks.filter((s) => s.life > 0);

  if (match.p1.hp <= 0 || match.p2.hp <= 0) {
    endRound(match.p1.hp <= 0 ? match.p2 : match.p1, "ko");
  } else if (match.timeLeft <= 0) {
    endRound(match.p1.hp === match.p2.hp ? null : match.p1.hp > match.p2.hp ? match.p1 : match.p2, "time");
  }
  match.syncHud();
}

function loop() {
  const pressed = keyboard.takePressed();
  if (pressed.has("Enter")) {
    if (match.matchOver || !match.fighting) { match.resetMatch(); match.beginRound(); }
  }
  // A hidden tab freezes the bout: the round clock only runs while the
  // players can actually see the arena.
  if (!document.hidden) stepMatch(pressed);
  drawScene(ctx, match);
  requestAnimationFrame(loop);
}

canvas.addEventListener("click", () => {
  if (match.matchOver || !match.fighting) { match.resetMatch(); match.beginRound(); }
});

// Screenshot staging (?shot=start|play|end) or a normal idle attract screen.
const shot = new URLSearchParams(location.search).get("shot");
match.resetMatch();
if (shot) stageShotScene(shot, match);
drawScene(ctx, match);
if (!shot) requestAnimationFrame(loop);
