// render.js — canvas drawing: a sunset rooftop stage (gradient sky, sun,
// skyline silhouettes, rooftop floor with a parapet edge) and the two fighters
// built from plain shapes, posed by their current state: extended limbs while
// attacking, a raised guard while blocking, a lower stance while crouching,
// a spin-out pose when knocked out.

import { ARENA, MOVES } from "./fighters.js";

export function drawScene(ctx, match) {
  drawStage(ctx);
  drawFighter(ctx, match.p1);
  drawFighter(ctx, match.p2);
  drawSparks(ctx, match.sparks);
}

function drawStage(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, "#2b1055");
  sky.addColorStop(0.55, "#7597de");
  sky.addColorStop(0.78, "#ff9a5a");
  sky.addColorStop(1, "#ffd23f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Low sun on the horizon.
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(480, 300, 42, 0, Math.PI * 2);
  ctx.fill();

  // Distant skyline, two silhouette layers.
  ctx.fillStyle = "rgba(43,16,85,0.55)";
  const back = [0, 70, 150, 235, 330, 420, 520, 610, 705, 800, 880];
  back.forEach((x, i) => ctx.fillRect(x, 238 - (i % 3) * 26, 64, 130));
  ctx.fillStyle = "#1d0b38";
  const front = [30, 120, 210, 310, 405, 505, 600, 695, 790, 875];
  front.forEach((x, i) => ctx.fillRect(x, 268 - (i % 4) * 18, 56, 100));

  // Rooftop slab and its lit edge.
  ctx.fillStyle = "#3a3f4a";
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 4);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let x = 24; x < ARENA.width; x += 72) ctx.fillRect(x, ARENA.floorY + 22, 40, 5);
}

function drawFighter(ctx, f) {
  const dir = f.facing;
  const crouch = f.crouching ? 16 : 0;
  const baseY = f.y - crouch;
  const hipY = baseY - 52;
  const shoulderY = baseY - 96 + crouch;
  ctx.save();
  ctx.translate(f.x, 0);

  // Legs.
  ctx.strokeStyle = f.trim;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-10 * dir, baseY);
  ctx.moveTo(0, hipY);
  ctx.lineTo(13 * dir, baseY);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = f.body;
  ctx.fillRect(-14, shoulderY, 28, hipY - shoulderY + 6);
  // Belt.
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(-14, hipY - 4, 28, 6);

  // Head.
  ctx.fillStyle = f.skin;
  ctx.beginPath();
  ctx.arc(2 * dir, shoulderY - 14, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.hair;
  ctx.beginPath();
  ctx.arc(2 * dir, shoulderY - 19, 13, Math.PI, Math.PI * 2);
  ctx.fill();

  // Arms: guard up when blocking, extended on the attacking frames.
  ctx.strokeStyle = f.skin;
  ctx.lineWidth = 9;
  ctx.beginPath();
  if (f.state === "punch" || f.state === "special") {
    const reach = f.state === "special" ? MOVES.special.reach : MOVES.punch.reach;
    ctx.moveTo(8 * dir, shoulderY + 8);
    ctx.lineTo(dir * reach * 0.82, shoulderY + 2);
  } else if (f.blocking) {
    ctx.moveTo(8 * dir, shoulderY + 8);
    ctx.lineTo(20 * dir, shoulderY - 4);
    ctx.moveTo(8 * dir, shoulderY + 16);
    ctx.lineTo(20 * dir, shoulderY + 10);
  } else {
    ctx.moveTo(8 * dir, shoulderY + 8);
    ctx.lineTo(16 * dir, shoulderY + 30);
  }
  ctx.stroke();

  // Kick leg swings out past the standing legs.
  if (f.state === "kick") {
    ctx.strokeStyle = f.trim;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(dir * MOVES.kick.reach * 0.8, hipY - 8);
    ctx.stroke();
  }

  // Special move aura.
  if (f.state === "special") {
    ctx.fillStyle = "rgba(255,210,63,0.35)";
    ctx.beginPath();
    ctx.arc(dir * MOVES.special.reach * 0.82, shoulderY + 2, 17, 0, Math.PI * 2);
    ctx.fill();
  }

  // Knocked out: stars circling the head.
  if (f.state === "ko") {
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 3; i++) {
      const a = (Date.now() / 300 + i * 2.1) % (Math.PI * 2);
      ctx.fillRect(Math.cos(a) * 20 - 2, shoulderY - 34 + Math.sin(a) * 5, 5, 5);
    }
  }
  ctx.restore();
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 3, s.y - 3, 6, 6);
  }
}
