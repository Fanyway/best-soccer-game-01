// Team AI: pressing, support runs, passing choices and goalkeeping.
import { PITCH, TUNING, pitchPoint, goalCenter, attackGoal } from './config.js';
import { dist, angleTo, clamp } from './physics.js';

export function nearestPlayer(players, team, x, y) {
  let best = null, bd = Infinity;
  for (const p of players) {
    if (p.team !== team) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function ballCarrier(state) {
  return state.ball.owner;
}

function steer(p, tx, ty, dt, speedScale) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 6) { p.vx *= 0.9; p.vy *= 0.9; return; }
  const a = angleTo(p.x, p.y, tx, ty);
  const accel = TUNING.playerAccel * (speedScale || 0.85);
  p.vx += Math.cos(a) * accel * dt;
  p.vy += Math.sin(a) * accel * dt;
  const speed = Math.hypot(p.vx, p.vy);
  const cap = TUNING.playerMax * (speedScale || 0.85);
  if (speed > cap) { p.vx = p.vx / speed * cap; p.vy = p.vy / speed * cap; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.vx *= Math.pow(TUNING.friction, dt * 60);
  p.vy *= Math.pow(TUNING.friction, dt * 60);
  p.x = clamp(p.x, PITCH.x + 4, PITCH.x + PITCH.w - 4);
  p.y = clamp(p.y, PITCH.y + 4, PITCH.y + PITCH.h - 4);
  if (speed > 20) p.facing = Math.atan2(p.vy, p.vx);
}

// Home teammates without the ball: hold shape, push up when we attack, offer a pass.
export function updateTeammates(state, dt) {
  const ball = state.ball;
  for (const p of state.players) {
    if (p.team !== 0 || p === state.controlled || p === ball.owner) continue;
    if (p.role === 'GK') { updateGoalkeeper(state, p, dt); continue; }
    const home = pitchPoint(p.spot.x, p.spot.y, 0);
    // Shift the whole shape toward the ball when attacking.
    const shift = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.18;
    let tx = home.x + shift, ty = home.y;
    if (ball.owner && ball.owner.team === 0) {
      // Make a forward run / offer support ahead of the carrier.
      tx = clamp(home.x + 90, PITCH.x, PITCH.x + PITCH.w);
      ty = clamp(ty + (ball.y - ty) * 0.25, PITCH.y + 20, PITCH.y + PITCH.h - 20);
    }
    steer(p, tx, ty, dt, 0.8);
  }
}

// Away team: the nearest two press the ball, the rest hold shape; the carrier shoots or passes.
export function updateOpponents(state, dt, onShoot, onPass) {
  const ball = state.ball;
  const carrier = ball.owner;
  const pressers = [...state.players].filter((p) => p.team === 1 && p.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  for (const p of state.players) {
    if (p.team !== 1) continue;
    if (p.role === 'GK') { updateGoalkeeper(state, p, dt); continue; }
    if (carrier && carrier.team === 1 && carrier === p) {
      // AI carrier: dribble toward goal, shoot close in, pass if crowded.
      const goal = attackGoal(1);
      const dGoal = dist(p.x, p.y, goal.x, goal.y);
      const nearestFoe = nearestPlayer(state.players, 0, p.x, p.y);
      const crowded = nearestFoe && dist(nearestFoe.x, nearestFoe.y, p.x, p.y) < 42;
      if (dGoal < 210 && Math.random() < dt * 1.4) { onShoot(p, 0.55 + Math.random() * 0.4); continue; }
      if (crowded && Math.random() < dt * 1.2) { onPass(p); continue; }
      steer(p, goal.x, goal.y + (Math.random() - 0.5) * 40, dt, 0.9);
      continue;
    }
    if (pressers[0] === p || pressers[1] === p) {
      steer(p, ball.x, ball.y, dt, 0.95);
    } else {
      const home = pitchPoint(p.spot.x, p.spot.y, 1);
      steer(p, home.x, home.y, dt, 0.75);
    }
  }
}

export function updateGoalkeeper(state, keeper, dt) {
  const ball = state.ball;
  const goal = goalCenter(keeper.team);
  const targetY = clamp(ball.y, goal.y - 58, goal.y + 58);
  const targetX = goal.x + (keeper.team === 0 ? 10 : -10);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const incoming = keeper.team === 0 ? ball.vx < -260 : ball.vx > 260;
  const close = dist(ball.x, ball.y, goal.x, goal.y) < 190;
  // Dive: sprint across the mouth when a hard shot is coming in.
  const scale = incoming && close ? 1.25 : 0.85;
  steer(keeper, targetX, targetY, dt, scale);
  // A keeper smothering a slow ball near him claims it and clears it.
  if (dist(keeper.x, keeper.y, ball.x, ball.y) < 26 && ballSpeed < 320 && ball.owner !== keeper) {
    ball.owner = keeper;
    ball.x = keeper.x; ball.y = keeper.y; ball.vx = 0; ball.vy = 0;
    keeper.clearTimer = 0.6;
  }
  if (keeper.clearTimer > 0) {
    keeper.clearTimer -= dt;
    if (keeper.clearTimer <= 0) {
      const mate = nearestPlayer(state.players, keeper.team, keeper.x + (keeper.team === 0 ? 200 : -200), keeper.y);
      if (mate) {
        const a = angleTo(keeper.x, keeper.y, mate.x, mate.y);
        ball.vx = Math.cos(a) * 480; ball.vy = Math.sin(a) * 480; ball.owner = null;
      }
    }
  }
}

// Best pass target: the teammate most in the direction the carrier faces, preferring forward.
export function choosePassTarget(state, carrier) {
  const goal = attackGoal(carrier.team);
  let best = null, bestScore = -Infinity;
  for (const p of state.players) {
    if (p.team !== carrier.team || p === carrier) continue;
    const d = dist(carrier.x, carrier.y, p.x, p.y);
    if (d < 30 || d > 420) continue;
    const a = angleTo(carrier.x, carrier.y, p.x, p.y);
    const facingScore = Math.cos(a - carrier.facing);
    const forwardScore = carrier.team === 0 ? (p.x - carrier.x) / 400 : (carrier.x - p.x) / 400;
    const foe = nearestPlayer(state.players, 1 - carrier.team, p.x, p.y);
    const openScore = foe ? dist(foe.x, foe.y, p.x, p.y) / 200 : 0;
    const score = facingScore * 2 + forwardScore + openScore - d / 600;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}
