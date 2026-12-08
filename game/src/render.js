// Sunset Cup rendering: stands, striped pitch, goals, players, ball and effects.
import { CANVAS_W, CANVAS_H, PITCH, GOAL, TEAMS, PLAYER_R, BALL_R } from './config.js';

function drawPitch(ctx, time) {
  // Surrounds: dusk stands.
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, '#1b2a4a'); grad.addColorStop(1, '#101c2e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Floodlight glow.
  ctx.fillStyle = 'rgba(255, 240, 180, 0.08)';
  ctx.beginPath(); ctx.ellipse(180, 20, 260, 60, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(780, 20, 260, 60, 0, 0, Math.PI * 2); ctx.fill();
  // Grass stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e50' : '#2a8f47';
    ctx.fillRect(PITCH.x + i * PITCH.w / 10, PITCH.y, PITCH.w / 10 + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath(); ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y); ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes and arcs.
  for (const side of [0, 1]) {
    const bx = side === 0 ? PITCH.x : PITCH.x + PITCH.w - 132;
    ctx.strokeRect(bx, PITCH.y + PITCH.h / 2 - 118, 132, 236);
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w - 52;
    ctx.strokeRect(gx, PITCH.y + PITCH.h / 2 - 66, 52, 132);
    const px = side === 0 ? PITCH.x + 92 : PITCH.x + PITCH.w - 92;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(px, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) { ctx.beginPath(); ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2); ctx.stroke(); }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, cy - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
    ctx.strokeRect(gx, cy - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(gx + i * GOAL.depth / 5, cy - GOAL.half); ctx.lineTo(gx + i * GOAL.depth / 5, cy + GOAL.half); ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath(); ctx.moveTo(gx, cy - GOAL.half + i * GOAL.half * 2 / 8); ctx.lineTo(gx + GOAL.depth, cy - GOAL.half + i * GOAL.half * 2 / 8); ctx.stroke();
    }
  }
}

function drawCrowd(ctx, state, time) {
  for (const fan of state.crowd) {
    const bounce = fan.excited > 0.2 ? Math.abs(Math.sin(time * 9 + fan.phase)) * 7 * fan.excited : Math.sin(time * 2 + fan.phase) * 1;
    ctx.fillStyle = `hsl(${Math.floor(fan.hue * 360)}, 70%, ${fan.excited > 0.2 ? 72 : 58}%)`;
    ctx.beginPath(); ctx.arc(fan.x, fan.y - bounce, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(ctx, p, state, time) {
  const team = TEAMS[p.team];
  const isControlled = state.controlled === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
  }
  // Body: jersey circle with trim ring and number.
  ctx.fillStyle = p.role === 'GK' ? team.keeper : team.main;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.trim; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#111'; ctx.font = 'bold 11px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Facing tick.
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.facing) * (PLAYER_R + 4), p.y + Math.sin(p.facing) * (PLAYER_R + 4)); ctx.stroke();
  // Stamina bar under the controlled player.
  if (isControlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(p.x - 16, p.y + PLAYER_R + 8, 32, 5);
    ctx.fillStyle = p.stamina > 25 ? '#37d67a' : '#ff5040'; ctx.fillRect(p.x - 16, p.y + PLAYER_R + 8, 32 * p.stamina / 100, 5);
  }
}

function drawBall(ctx, ball, time) {
  const speed = Math.hypot(ball.vx, ball.vy);
  // Motion trail.
  if (speed > 240) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ball.x - ball.vx * 0.045, ball.y - ball.vy * 0.045); ctx.lineTo(ball.x, ball.y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + BALL_R + 3, BALL_R, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(ball.x + Math.cos(ball.spin) * 2.5, ball.y + Math.sin(ball.spin) * 2.5, 2.4, 0, Math.PI * 2); ctx.fill();
}

export function render(ctx, state, time) {
  drawPitch(ctx, time);
  drawGoals(ctx);
  drawCrowd(ctx, state, time);
  // Players sorted so the ball carrier draws on top.
  const sorted = [...state.players].sort((a, b) => (a === state.ball.owner ? 1 : 0) - (b === state.ball.owner ? 1 : 0));
  for (const p of sorted) drawPlayer(ctx, p, state, time);
  drawBall(ctx, state.ball, time);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  // Charge meter above the carrier while shooting.
  if (state.charging && state.ball.owner) {
    const o = state.ball.owner;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(o.x - 22, o.y - 34, 44, 8);
    ctx.fillStyle = state.charge > 0.7 ? '#ff5040' : '#f2b705';
    ctx.fillRect(o.x - 22, o.y - 34, 44 * state.charge, 8);
  }
  // Countdown / goal banner inside the canvas.
  if (state.phase === 'countdown') {
    ctx.fillStyle = 'rgba(8,20,38,0.45)'; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#f2b705'; ctx.font = '900 64px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.countdown > 1.2 ? 'READY…' : 'KICK-OFF!', CANVAS_W / 2, CANVAS_H / 2);
  }
  if (state.phase === 'goal') {
    ctx.fillStyle = '#f2b705'; ctx.font = '900 54px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 8;
    ctx.strokeText('GOAL!', CANVAS_W / 2, 150);
    ctx.fillText('GOAL!', CANVAS_W / 2, 150);
  }
}
