// Ball and player physics: movement, friction, walls, goals and tackles.
import { PITCH, GOAL, PLAYER_R, BALL_R, TUNING } from './config.js';

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

export function movePlayer(p, ax, ay, dt, sprinting) {
  const max = sprinting ? TUNING.sprintMax : TUNING.playerMax;
  const tired = p.stamina < 25 ? 0.82 : 1;
  p.vx += ax * TUNING.playerAccel * dt;
  p.vy += ay * TUNING.playerAccel * dt;
  const speed = Math.hypot(p.vx, p.vy);
  const cap = max * tired;
  if (speed > cap) { p.vx = p.vx / speed * cap; p.vy = p.vy / speed * cap; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.vx *= Math.pow(TUNING.friction, dt * 60);
  p.vy *= Math.pow(TUNING.friction, dt * 60);
  p.x = clamp(p.x, PITCH.x - GOAL.depth + PLAYER_R, PITCH.x + PITCH.w + GOAL.depth - PLAYER_R);
  p.y = clamp(p.y, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
  if (speed > 20) p.facing = Math.atan2(p.vy, p.vx);
}

export function moveBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(TUNING.ballFriction, dt * 60);
  ball.vy *= Math.pow(TUNING.ballFriction, dt * 60);
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
  if (Math.hypot(ball.vx, ball.vy) < 8) { ball.vx = 0; ball.vy = 0; }
}

// Returns 'left' | 'right' when the ball fully crosses a goal line inside the mouth, else null.
// Otherwise bounces the ball off the pitch walls (goal mouths are open).
export function checkGoalOrBounce(ball) {
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL.half;
  // A goal counts once the ball's centre is well past the goal line, inside the
  // mouth — before the net's back wall (at depth - ball radius) can stop it.
  if (ball.x < PITCH.x - 12 && inMouth) return 'left';
  if (ball.x > PITCH.x + PITCH.w + 12 && inMouth) return 'right';
  if (ball.x - BALL_R < PITCH.x) {
    if (inMouth && ball.x < PITCH.x) { /* inside the mouth: let it travel into the net */ }
    else { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx) * TUNING.ballWallBounce; }
  }
  if (ball.x + BALL_R > PITCH.x + PITCH.w) {
    if (inMouth && ball.x > PITCH.x + PITCH.w) { /* into the net */ }
    else { ball.x = PITCH.x + PITCH.w - BALL_R; ball.vx = -Math.abs(ball.vx) * TUNING.ballWallBounce; }
  }
  if (ball.y - BALL_R < PITCH.y) { ball.y = PITCH.y + BALL_R; ball.vy = Math.abs(ball.vy) * TUNING.ballWallBounce; }
  if (ball.y + BALL_R > PITCH.y + PITCH.h) { ball.y = PITCH.y + PITCH.h - BALL_R; ball.vy = -Math.abs(ball.vy) * TUNING.ballWallBounce; }
  // Net back walls
  if (ball.x < PITCH.x - GOAL.depth + BALL_R) { ball.x = PITCH.x - GOAL.depth + BALL_R; ball.vx = Math.abs(ball.vx) * 0.3; }
  if (ball.x > PITCH.x + PITCH.w + GOAL.depth - BALL_R) { ball.x = PITCH.x + PITCH.w + GOAL.depth - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.3; }
  return null;
}

// Keep players from overlapping each other.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      const d = dist(a.x, a.y, b.x, b.y);
      const min = PLAYER_R * 2 - 2;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

// A defender close to the ball carrier can win it with a poke tackle.
export function tryTackle(defender, ball, carrier) {
  if (!carrier || carrier.team === defender.team) return false;
  if (dist(defender.x, defender.y, ball.x, ball.y) < TUNING.tackleRange && Math.hypot(ball.vx, ball.vy) < 260) {
    const a = angleTo(defender.x, defender.y, ball.x, ball.y);
    ball.vx = Math.cos(a) * 260; ball.vy = Math.sin(a) * 260;
    ball.owner = null;
    return true;
  }
  return false;
}
