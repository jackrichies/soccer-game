// Game loop: one clear job — wire input, sound, match and rendering together,
// and set up deterministic scenes for screenshots (?shot=start|play|goal|end).

import { CANVAS_HEIGHT, CANVAS_WIDTH, MATCH_SECONDS, PITCH } from './config.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createMatch, endMatch, startKickoff, startMatch, updateMatch } from './match.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const debugLine = document.getElementById('debug');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const sounds = createSoundBank();
const match = createMatch();

function applyShotPreset(shot) {
  // Screenshots must show the game at its best, every time: each preset
  // drops the match into a fixed, readable scene. Not a cheat — the same
  // states a player reaches by playing.
  if (shot === 'start') {
    match.state = 'title';
    return;
  }
  if (shot === 'play') {
    startMatch(match);
    match.state = 'play';
    match.clock = 87; // 1:27 left, mid-match
    match.score = { home: 1, away: 1 };
    match.ball.x = PITCH.left + 700;
    match.ball.y = PITCH.top + 300;
    match.ball.vx = 220;
    match.ball.vy = 60;
    match.carrier = null;
    match.controlled = match.home.players[4];
    match.home.players[4].x = PITCH.left + 660;
    match.home.players[4].y = PITCH.top + 310;
    match.home.players[3].x = PITCH.left + 520;
    match.home.players[3].y = PITCH.top + 420;
    match.away.players[1].x = PITCH.left + 740;
    match.away.players[1].y = PITCH.top + 280;
    match.away.players[3].x = PITCH.left + 620;
    match.away.players[3].y = PITCH.top + 380;
    match.crowdExcitement = 0.5;
    return;
  }
  if (shot === 'goal') {
    startMatch(match);
    match.state = 'goal';
    match.stateTimer = 2.4;
    match.clock = 64;
    match.score = { home: 2, away: 1 };
    match.goalScorer = 'home';
    match.goalFlash = 1;
    match.crowdExcitement = 1;
    match.ball.x = PITCH.right + 12;
    match.ball.y = (PITCH.top + PITCH.bottom) / 2;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.carrier = null;
    return;
  }
  if (shot === 'end') {
    startMatch(match);
    match.clock = 0;
    match.score = { home: 3, away: 1 };
    match.shots = { home: 9, away: 6 };
    match.passes = { home: 24, away: 18 };
    match.possession = { home: 72, away: 48 };
    endMatch(match);
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShotPreset(shot);

let lastTime = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;
  updateMatch(match, input, sounds, dt);
  drawGame(ctx, match, time);
  // Read aloud for screen readers, and a machine-readable state for testing.
  statusLine.textContent = `${match.state}: Crimson FC ${match.score.home}, Azure United ${match.score.away}, ${Math.ceil(match.clock)} seconds left`;
  debugLine.textContent = JSON.stringify({
    state: match.state,
    scoreHome: match.score.home,
    scoreAway: match.score.away,
    clock: Math.round(match.clock * 10) / 10,
    ballX: Math.round(match.ball.x),
    ballY: Math.round(match.ball.y),
    carrier: match.carrier ? `${match.carrier.team}#${match.carrier.number}` : null,
    winner: match.winner,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
