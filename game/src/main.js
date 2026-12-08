// Sunset Cup bootstrap: game loop, HUD, overlays and menu buttons.
import { createMatch, startMatch, updateMatch, formatClock, winnerText } from './game.js';
import { createInput, endFrame } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { ensureAudio, playClick, playWhistle } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const toast = document.getElementById('toast');
const scoreHome = document.getElementById('scoreHome');
const scoreAway = document.getElementById('scoreAway');
const clockEl = document.getElementById('clock');
const phaseLabel = document.getElementById('phaseLabel');
const staminaFill = document.getElementById('staminaFill');

const state = createMatch();
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let lastPhase = state.phase;
let toastTimer = 0;

function showMenu() {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <h1>SUNSET CUP</h1>
    <p><b>Ember Foxes</b> vs <b>Azure Waves</b> — fast 5v5 arcade soccer under the floodlights.
    Three minutes, one cup. Pass to shape the move, sprint to press, charge your shot.</p>
    <p>Move with WASD or arrows. Hold <b>Space</b> to charge a shot, <b>X</b> to pass,
    <b>Shift</b> to sprint, or click the pitch to shoot at the click.</p>
    <button id="startBtn">KICK OFF — 3 MINUTES</button>`;
  document.getElementById('startBtn').addEventListener('click', () => {
    ensureAudio(); playClick(); beginMatch();
  });
}

function showFullTime() {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <h2>FULL TIME</h2>
    <div class="big-score">${state.score[0]} — ${state.score[1]}</div>
    <p>${winnerText(state)}</p>
    <p>Ember Foxes ${state.score[0]} · Azure Waves ${state.score[1]} · 3 minutes, played to the whistle.</p>
    <button id="againBtn">PLAY AGAIN</button>`;
  document.getElementById('againBtn').addEventListener('click', () => {
    ensureAudio(); playClick(); beginMatch();
  });
}

function showPaused() {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `<h2>PAUSED</h2><p>Take a breath. The Foxes are waiting.</p><button id="resumeBtn">RESUME</button>`;
  document.getElementById('resumeBtn').addEventListener('click', () => {
    ensureAudio(); playClick(); state.phase = 'play'; overlay.classList.add('hidden');
  });
}

function beginMatch() {
  overlay.classList.add('hidden');
  startMatch(state);
}

function showToast(text) {
  toast.textContent = text;
  toast.classList.add('show');
  toastTimer = 1.6;
}

function syncHud() {
  scoreHome.textContent = String(state.score[0]);
  scoreAway.textContent = String(state.score[1]);
  clockEl.textContent = formatClock(state.timeLeft);
  phaseLabel.textContent = state.phase === 'menu' ? 'KICK-OFF' : state.phase === 'play' ? '2ND HALF'.replace('2ND', state.timeLeft > 90 ? '1ST' : '2ND')
    : state.phase === 'goal' ? 'GOAL!' : state.phase === 'fulltime' ? 'FULL TIME'
    : state.phase === 'countdown' ? 'KICK-OFF' : state.phase.toUpperCase();
  staminaFill.style.width = Math.round(state.controlled ? state.controlled.stamina : 100) + '%';
  if (state.phase === 'goal' && lastPhase !== 'goal') showToast(state.message);
  if (state.phase === 'fulltime' && lastPhase !== 'fulltime') showFullTime();
  if (state.phase === 'menu' && lastPhase !== 'menu') showMenu();
  lastPhase = state.phase;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (input.restartPressed && state.phase !== 'menu') { playWhistle(false); beginMatch(); }
  if (input.pausePressed) {
    if (state.phase === 'play') { state.phase = 'paused'; showPaused(); }
    else if (state.phase === 'paused') { state.phase = 'play'; overlay.classList.add('hidden'); }
  }
  if (state.phase === 'play' || state.phase === 'countdown' || state.phase === 'goal') {
    updateMatch(state, input, dt);
  }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toast.classList.remove('show'); }
  render(ctx, state, now / 1000);
  syncHud();
  endFrame(input);
  requestAnimationFrame(frame);
}

if (applyShot(state, shot)) {
  overlay.classList.add('hidden');
  if (shot === 'start') showMenu();
  if (shot === 'end') showFullTime();
  if (shot === 'goal') showToast(state.message);
  lastPhase = state.phase;
} else {
  showMenu();
}
requestAnimationFrame(frame);

// Expose the match for play-testing in the console.
window.sunsetCup = { state, startMatch: () => beginMatch() };
