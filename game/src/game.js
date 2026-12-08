// Sunset Cup match state: kickoff, play, goals, full-time, stamina and shooting.
import { PITCH, GOAL, MATCH_SECONDS, FORMATION, TUNING, pitchPoint, attackGoal } from './config.js';
import { clamp, dist, angleTo, movePlayer, moveBall, checkGoalOrBounce, separatePlayers, tryTackle } from './physics.js';
import { nearestPlayer, updateTeammates, updateOpponents, choosePassTarget } from './ai.js';
import { playKick, playPass, playWhistle, playGoalCheer, setCrowd } from './audio.js';

export function makePlayer(team, spot, index) {
  const pos = pitchPoint(spot.x, spot.y, team);
  return {
    team, role: spot.role, num: spot.num, spot,
    x: pos.x, y: pos.y, vx: 0, vy: 0,
    facing: team === 0 ? 0 : Math.PI,
    stamina: 100, clearTimer: 0, index,
  };
}

export function createMatch() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((spot, i) => players.push(makePlayer(team, spot, team * 5 + i)));
  }
  const state = {
    players, ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, spin: 0, owner: null },
    score: [0, 0], timeLeft: MATCH_SECONDS, phase: 'menu',
    countdown: 0, goalTimer: 0, goalScorer: -1, message: '',
    excitement: 0.25, particles: [], charge: 0, charging: false,
    controlled: players[4], lastTouch: -1, crowd: [],
  };
  buildCrowd(state);
  kickoff(state, 0);
  return state;
}

export function buildCrowd(state) {
  state.crowd = [];
  for (let i = 0; i < 260; i++) {
    const side = i % 4;
    let x, y;
    if (side === 0) { x = 14 + Math.random() * 932; y = 8 + Math.random() * 30; }
    else if (side === 1) { x = 14 + Math.random() * 932; y = 566 + Math.random() * 26; }
    else if (side === 2) { x = 8 + Math.random() * 44; y = 60 + Math.random() * 480; }
    else { x = 908 + Math.random() * 44; y = 60 + Math.random() * 480; }
    state.crowd.push({ x, y, hue: Math.random(), phase: Math.random() * 6.28, excited: 0 });
  }
}

export function kickoff(state, team) {
  for (const p of state.players) {
    const pos = pitchPoint(p.spot.x, p.spot.y, p.team);
    p.x = pos.x; p.y = pos.y; p.vx = 0; p.vy = 0; p.stamina = 100;
    p.facing = p.team === 0 ? 0 : Math.PI;
  }
  state.ball.x = PITCH.x + PITCH.w / 2; state.ball.y = PITCH.y + PITCH.h / 2;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.spin = 0;
  const fw = state.players.find((p) => p.team === team && p.role === 'FW');
  state.ball.owner = fw || null;
  state.controlled = team === 0 ? fw : nearestPlayer(state.players, 0, state.ball.x, state.ball.y);
  state.charge = 0; state.charging = false;
}

export function startMatch(state) {
  state.score = [0, 0]; state.timeLeft = MATCH_SECONDS;
  state.phase = 'countdown'; state.countdown = 2.4; state.message = '';
  kickoff(state, 0);
  playWhistle(false);
}

export function shootBall(state, player, power, dirX, dirY) {
  const len = Math.hypot(dirX, dirY) || 1;
  const speed = TUNING.shotMin + (TUNING.shotMax - TUNING.shotMin) * clamp(power, 0, 1);
  state.ball.vx = dirX / len * speed;
  state.ball.vy = dirY / len * speed;
  state.ball.owner = null;
  state.lastTouch = player.team;
  playKick(power);
  spawnParticles(state, state.ball.x, state.ball.y, 6, '#ffffff');
}

export function passBall(state, player) {
  const target = choosePassTarget(state, player);
  if (!target) return false;
  const leadX = target.x + target.vx * 0.25, leadY = target.y + target.vy * 0.25;
  const a = angleTo(player.x, player.y, leadX, leadY);
  state.ball.vx = Math.cos(a) * TUNING.passSpeed;
  state.ball.vy = Math.sin(a) * TUNING.passSpeed;
  state.ball.owner = null;
  state.lastTouch = player.team;
  playPass();
  return true;
}

export function spawnParticles(state, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    state.particles.push({ x, y, vx: Math.cos(a) * (60 + Math.random() * 160), vy: Math.sin(a) * (60 + Math.random() * 160) - 60, life: 0.6 + Math.random() * 0.5, color });
  }
}

function celebrateGoal(state, scoringTeam) {
  state.score[scoringTeam]++;
  state.phase = 'goal'; state.goalTimer = 2.6; state.goalScorer = scoringTeam;
  state.excitement = 1;
  state.message = scoringTeam === 0 ? 'GOAL! EMBER FOXES!' : 'GOAL! AZURE WAVES!';
  playGoalCheer();
  const goal = attackGoal(scoringTeam);
  const colors = scoringTeam === 0 ? ['#ff6b35', '#ffd166', '#ffffff'] : ['#2aa8ff', '#bfe9ff', '#ffffff'];
  for (let i = 0; i < 90; i++) spawnParticles(state, goal.x, goal.y + (Math.random() - 0.5) * 90, 1, colors[i % 3]);
  for (const fan of state.crowd) fan.excited = 1;
}

export function updateMatch(state, input, dt) {
  // Crowd always breathes, particles always fall.
  state.excitement += (0.25 - state.excitement) * dt * 0.4;
  for (const fan of state.crowd) fan.excited = Math.max(0, fan.excited - dt * 0.25);
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.life -= dt; }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) { state.phase = 'play'; state.message = ''; }
    return;
  }
  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    moveBall(state.ball, dt);
    if (state.goalTimer <= 0) {
      kickoff(state, 1 - state.goalScorer);
      state.phase = state.timeLeft > 0 ? 'countdown' : 'fulltime';
      state.countdown = 1.6;
      if (state.phase === 'fulltime') { state.message = 'FULL TIME'; playWhistle(true); }
    }
    return;
  }
  if (state.phase !== 'play') return;

  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'fulltime'; state.message = 'FULL TIME';
    state.ball.vx = 0; state.ball.vy = 0;
    playWhistle(true);
    return;
  }

  const ball = state.ball;
  const controlled = state.controlled;

  // --- Player-controlled Fox ---
  const sprinting = input.sprint && controlled.stamina > 5 && (input.moveX !== 0 || input.moveY !== 0);
  movePlayer(controlled, input.moveX, input.moveY, dt, sprinting);
  controlled.stamina = clamp(controlled.stamina + (sprinting ? -TUNING.staminaDrain : TUNING.staminaRegen) * dt, 0, 100);

  // Auto-switch control to the Fox nearest the ball when the other team has it.
  if (!ball.owner || ball.owner.team === 1) {
    const near = nearestPlayer(state.players, 0, ball.x, ball.y);
    if (near && near.role !== 'GK' && near !== controlled) state.controlled = near;
  }

  // Charge a shot while Space is held by the carrier.
  if (ball.owner === controlled) {
    if (input.shootHeld) { state.charging = true; state.charge = clamp(state.charge + dt * 1.4, 0, 1); }
    if (input.shootReleased && state.charging) {
      const goal = attackGoal(0);
      const aimY = goal.y + (input.moveY * 40);
      shootBall(state, controlled, 0.35 + state.charge * 0.65, goal.x - controlled.x, aimY - controlled.y);
      state.charging = false; state.charge = 0;
    }
    if (input.passPressed) passBall(state, controlled);
  } else if (input.passPressed) {
    // Pressing X off the ball: nearest Fox presses toward it.
    state.controlled = nearestPlayer(state.players, 0, ball.x, ball.y) || state.controlled;
  }
  if (input.clickShot && ball.owner === controlled) {
    const goal = attackGoal(0);
    const dx = input.clickX - controlled.x, dy = input.clickY - controlled.y;
    shootBall(state, controlled, 0.8, dx, dy);
    state.charging = false; state.charge = 0;
  }

  updateTeammates(state, dt);
  updateOpponents(state, dt,
    (p, power) => { const g = attackGoal(1); shootBall(state, p, power, g.x - p.x, g.y - p.y + (Math.random() - 0.5) * 50); },
    (p) => passBall(state, p));

  // Dribble: the ball rides just ahead of its owner.
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.facing) * 16;
    ball.y = o.y + Math.sin(o.facing) * 16;
    ball.vx = o.vx; ball.vy = o.vy;
  } else {
    moveBall(ball, dt);
    const goalSide = checkGoalOrBounce(ball);
    if (goalSide) {
      // Left goal belongs to team 0, right to team 1; the other team scores.
      celebrateGoal(state, goalSide === 'left' ? 1 : 0);
      return;
    }
    // Anyone close to a loose slow ball takes it.
    for (const p of state.players) {
      if (dist(p.x, p.y, ball.x, ball.y) < 20 && Math.hypot(ball.vx, ball.vy) < 300) {
        ball.owner = p;
        if (p.team === 0 && p.role !== 'GK') state.controlled = p;
        break;
      }
    }
  }

  // Tackles by defenders near the carrier.
  if (ball.owner) {
    for (const p of state.players) {
      if (tryTackle(p, ball, ball.owner)) { spawnParticles(state, ball.x, ball.y, 5, '#ffe08a'); break; }
    }
  }
  separatePlayers(state.players);
  setCrowd(state.excitement);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

export function winnerText(state) {
  if (state.score[0] > state.score[1]) return 'Ember Foxes win the Sunset Cup!';
  if (state.score[1] > state.score[0]) return 'Azure Waves win the Sunset Cup!';
  return 'A sunset draw — honours shared!';
}
