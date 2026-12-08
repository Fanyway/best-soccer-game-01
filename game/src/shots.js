// Staged screenshot scenes: ?shot=start|play|goal|end puts the real game in a
// readable, deterministic state so each screenshot shows the match at its best.
import { PITCH } from './config.js';
import { kickoff } from './game.js';

function lineUp(state, ballX, ballY) {
  kickoff(state, 0);
  state.ball.x = ballX; state.ball.y = ballY;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.owner = null;
}

export function applyShot(state, shot) {
  if (!shot) return false;
  if (shot === 'start') {
    lineUp(state, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    state.phase = 'menu'; state.score = [0, 0]; state.timeLeft = 180;
    state.message = '';
    return true;
  }
  if (shot === 'play') {
    lineUp(state, PITCH.x + PITCH.w * 0.58, PITCH.y + PITCH.h * 0.42);
    // A lively mid-match moment: Foxes pressing, one Fox carrying the ball.
    const carrier = state.players.find((p) => p.team === 0 && p.role === 'FW');
    const foe = state.players.find((p) => p.team === 1 && p.role === 'DF');
    carrier.x = state.ball.x - 18; carrier.y = state.ball.y;
    state.ball.owner = carrier; state.controlled = carrier;
    foe.x = state.ball.x + 52; foe.y = state.ball.y + 26;
    state.phase = 'play'; state.score = [1, 0]; state.timeLeft = 83;
    state.excitement = 0.6;
    return true;
  }
  if (shot === 'goal') {
    lineUp(state, PITCH.x + PITCH.w - 30, PITCH.y + PITCH.h / 2);
    state.ball.vx = 120; state.ball.vy = 0;
    state.phase = 'goal'; state.goalTimer = 2.4; state.goalScorer = 0;
    state.score = [2, 1]; state.timeLeft = 41; state.excitement = 1;
    state.message = 'GOAL! EMBER FOXES!';
    for (const fan of state.crowd) fan.excited = 1;
    return true;
  }
  if (shot === 'end') {
    lineUp(state, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    state.phase = 'fulltime'; state.score = [2, 1]; state.timeLeft = 0;
    state.message = 'FULL TIME';
    return true;
  }
  return false;
}
