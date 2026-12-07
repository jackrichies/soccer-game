// Rendering: one clear job — draw the pitch, the players, the ball, the
// crowd and every screen (title, goal banner, full time) on the canvas.

import {
  BALL_RADIUS, CANVAS_HEIGHT, CANVAS_WIDTH, GOAL_DEPTH, GOAL_MOUTH,
  MATCH_SECONDS, PITCH, PLAYER_RADIUS, TEAMS,
} from './config.js';

const STRIPES = ['#3d9b4f', '#358a45'];
const LINE_COLOR = 'rgba(255,255,255,0.85)';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function drawCrowd(ctx, match, time) {
  // Two stands of dots above and below the pitch; they bounce harder the
  // more excited the crowd is (a goal sends excitement to 1).
  const bounce = 1 + match.crowdExcitement * 7;
  const colors = ['#f5d76e', '#e8e8e8', '#e07856', '#7fb3d5', '#f0a6c0', '#9b59b6'];
  for (const standY of [26, CANVAS_HEIGHT - 30]) {
    for (let i = 0; i < 220; i++) {
      const x = 40 + (i * 5.4) % (CANVAS_WIDTH - 80);
      const row = Math.floor(i / 55);
      const y = standY + row * 9;
      const phase = (i * 0.7 + time * 3) % (Math.PI * 2);
      const lift = Math.abs(Math.sin(phase)) * bounce * match.crowdExcitement;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(x, y - lift, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPitch(ctx) {
  // Mowing stripes, then every marked area: boundary, halfway line, centre
  // circle and spot, penalty boxes, six-yard boxes, arcs and corner arcs.
  const width = PITCH.right - PITCH.left;
  const stripeWidth = width / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = STRIPES[i % 2];
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = LINE_COLOR;
  ctx.fillStyle = LINE_COLOR;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, width, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  const midX = (PITCH.left + PITCH.right) / 2;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  ctx.beginPath();
  ctx.moveTo(midX, PITCH.top);
  ctx.lineTo(midX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty arcs on both ends.
  for (const side of [1, -1]) {
    const boxX = side === 1 ? PITCH.left : PITCH.right - 150;
    ctx.strokeRect(boxX, midY - 150, 150, 300);
    const sixX = side === 1 ? PITCH.left : PITCH.right - 62;
    ctx.strokeRect(sixX, midY - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(side === 1 ? PITCH.left + 108 : PITCH.right - 108, midY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const arcX = side === 1 ? PITCH.left + 108 : PITCH.right - 108;
    ctx.arc(arcX, midY, 62, side === 1 ? -0.9 : Math.PI - 0.9, side === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(arcX, midY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const corner of [[PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2], [PITCH.left, PITCH.bottom, -Math.PI / 2], [PITCH.right, PITCH.bottom, Math.PI]]) {
      ctx.beginPath();
      ctx.arc(corner[0], corner[1], 14, corner[2], corner[2] + Math.PI / 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  // Posts and a net that reads as a net: cross-hatched lines inside a box.
  for (const side of [1, -1]) {
    const goalX = side === 1 ? PITCH.left - GOAL_DEPTH : PITCH.right;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(goalX, GOAL_MOUTH.top, GOAL_DEPTH, GOAL_MOUTH.bottom - GOAL_MOUTH.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let x = goalX; x <= goalX + GOAL_DEPTH; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, GOAL_MOUTH.top);
      ctx.lineTo(x, GOAL_MOUTH.bottom);
      ctx.stroke();
    }
    for (let y = GOAL_MOUTH.top; y <= GOAL_MOUTH.bottom; y += 7) {
      ctx.beginPath();
      ctx.moveTo(goalX, y);
      ctx.lineTo(goalX + GOAL_DEPTH, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    const postX = side === 1 ? PITCH.left : PITCH.right;
    ctx.fillRect(postX - 3, GOAL_MOUTH.top - 4, 6, 10);
    ctx.fillRect(postX - 3, GOAL_MOUTH.bottom - 6, 6, 10);
  }
}

function drawPlayer(ctx, player, isControlled, time) {
  const team = player.team === 'home' ? TEAMS.home : TEAMS.away;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS * 0.9, PLAYER_RADIUS * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: jersey circle, darker ring, number.
  ctx.fillStyle = team.dark;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
  // Stamina arc under a tired player.
  if (player.stamina < 40) {
    ctx.strokeStyle = player.stamina < 20 ? '#ff5a5a' : '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 10, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * player.stamina) / 100);
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  // A shot rises: the ball lifts off its shadow and grows slightly.
  const lift = ball.height * 26;
  const scale = 1 + ball.height * 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS - 1, BALL_RADIUS * (1 - ball.height * 0.3), BALL_RADIUS * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL_RADIUS * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL_RADIUS * 0.32 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - BALL_RADIUS * 0.55 * scale, ball.y - lift - BALL_RADIUS * 0.45 * scale, BALL_RADIUS * 0.18 * scale, 0, Math.PI * 2);
  ctx.arc(ball.x + BALL_RADIUS * 0.55 * scale, ball.y - lift - BALL_RADIUS * 0.45 * scale, BALL_RADIUS * 0.18 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const boardW = 460;
  const boardX = (CANVAS_WIDTH - boardW) / 2;
  const boardY = 8;
  ctx.fillStyle = 'rgba(10,16,12,0.88)';
  roundRect(ctx, boardX, boardY, boardW, 56, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.home.light;
  ctx.fillText(TEAMS.home.short, boardX + 108, boardY + 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.away.light;
  ctx.fillText(TEAMS.away.short, boardX + boardW - 108, boardY + 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home}  -  ${match.score.away}`, boardX + boardW / 2, boardY + 21);
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(formatClock(match.clock), boardX + boardW / 2, boardY + 45);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS.home.name, boardX + 108, boardY + 45);
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS.away.name, boardX + boardW - 108, boardY + 45);
  // Stamina bar for the controlled player, under the scoreboard.
  const player = match.controlled;
  if (player && (match.state === 'play' || match.state === 'kickoff')) {
    const barW = 200;
    const barX = (CANVAS_WIDTH - barW) / 2;
    const barY = boardY + 64;
    ctx.fillStyle = 'rgba(10,16,12,0.7)';
    roundRect(ctx, barX, barY, barW, 12, 6);
    ctx.fill();
    const staminaColor = player.stamina > 50 ? '#58d68d' : player.stamina > 25 ? '#ffd94d' : '#ff5a5a';
    ctx.fillStyle = staminaColor;
    roundRect(ctx, barX + 2, barY + 2, (barW - 4) * (player.stamina / 100), 8, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`STAMINA  #${player.number}  —  SHIFT to sprint`, CANVAS_WIDTH / 2, barY + 24);
  }
}

function drawGoalBanner(ctx, match) {
  if (!match.goalScorer) return;
  const team = match.goalScorer === 'home' ? TEAMS.home : TEAMS.away;
  const alpha = Math.min(1, match.goalFlash * 1.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, CANVAS_HEIGHT / 2 - 90, CANVAS_WIDTH, 150);
  ctx.fillStyle = team.light;
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(`${team.name}  —  ${match.score.home} : ${match.score.away}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 38);
  ctx.restore();
}

function drawConfetti(ctx, match, time) {
  if (!match.goalScorer || match.goalFlash <= 0.05) return;
  const colors = ['#ffd94d', '#ff5a6e', '#5b8cff', '#58d68d', '#ffffff'];
  for (let i = 0; i < 90; i++) {
    const seed = i * 137.5;
    const x = (seed * 7.3 + time * 60 * (1 + (i % 3))) % CANVAS_WIDTH;
    const y = (seed * 3.1 + time * 190 * (1 + (i % 4) * 0.3)) % CANVAS_HEIGHT;
    ctx.fillStyle = colors[i % colors.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(seed + time * 3);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

function drawTitleScreen(ctx, match, time) {
  ctx.fillStyle = 'rgba(6,12,8,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('MAKE.FUN  ·  BEST SOCCER GAME', CANVAS_WIDTH / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px Arial, sans-serif';
  ctx.fillText('SUNDOWN', CANVAS_WIDTH / 2, 285);
  ctx.fillText('KICKOFF', CANVAS_WIDTH / 2, 380);
  ctx.fillStyle = TEAMS.home.light;
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  vs  ${TEAMS.away.name}`, CANVAS_WIDTH / 2, 470);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('You are Crimson FC — attack the right-hand goal. 2:00 on the clock.', CANVAS_WIDTH / 2, 520);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText('WASD / Arrows — move      SPACE — shoot      X — pass      Click — pass to spot', CANVAS_WIDTH / 2, 560);
  ctx.fillText('SHIFT — sprint (drains stamina)      P — pause      M — mute', CANVAS_WIDTH / 2, 588);
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = `rgba(255,217,77,${pulse})`;
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('Press ENTER to kick off', CANVAS_WIDTH / 2, 650);
}

function drawFullTimeScreen(ctx, match) {
  ctx.fillStyle = 'rgba(6,12,8,0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const result = match.winner === 'home'
    ? { title: 'YOU WIN!', color: '#58d68d' }
    : match.winner === 'away'
      ? { title: 'AZURE WINS', color: '#5b8cff' }
      : { title: 'IT\'S A DRAW', color: '#ffd94d' };
  ctx.fillStyle = result.color;
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.fillText(result.title, CANVAS_WIDTH / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  ${match.score.home} — ${match.score.away}  ${TEAMS.away.name}`, CANVAS_WIDTH / 2, 340);
  ctx.font = '22px Arial, sans-serif';
  ctx.fillStyle = '#cfe8d4';
  const totalPossession = Math.max(1, match.possession.home + match.possession.away);
  const homePossession = Math.round((match.possession.home / totalPossession) * 100);
  ctx.fillText(`Shots   ${match.shots.home} — ${match.shots.away}      Passes   ${match.passes.home} — ${match.passes.away}`, CANVAS_WIDTH / 2, 420);
  ctx.fillText(`Possession   ${homePossession}% — ${100 - homePossession}%`, CANVAS_WIDTH / 2, 458);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Press ENTER for a rematch', CANVAS_WIDTH / 2, 540);
}

export function drawGame(ctx, match, time) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#122b18';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawCrowd(ctx, match, time);
  drawPitch(ctx);
  drawGoals(ctx);
  const allPlayers = [...match.home.players, ...match.away.players];
  for (const player of allPlayers) {
    drawPlayer(ctx, player, player === match.controlled && match.state === 'play', time);
  }
  drawBall(ctx, match.ball);
  drawConfetti(ctx, match, time);
  drawScoreboard(ctx, match);
  if (match.state === 'goal') drawGoalBanner(ctx, match);
  if (match.state === 'title') drawTitleScreen(ctx, match, time);
  if (match.state === 'fulltime') drawFullTimeScreen(ctx, match);
  if (match.paused && (match.state === 'play' || match.state === 'kickoff')) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press P to resume', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  }
}
