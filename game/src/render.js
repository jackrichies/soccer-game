// Rendering: one clear job — draw the pitch, the players, the ball, the
// crowd and every screen (title, goal banner, full time) on the canvas.
// Round 3 look: a sundown stadium — dusk sky, floodlights, long shadows,
// structured stands — so the game has a memorable identity, not flat green.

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

function drawSky(ctx, time) {
  // Dusk above the top stand: deep violet to burnt orange, a low sun, and
  // two floodlight towers. The sun sits right of centre so the scoreboard
  // (centre) stays on the darker part of the sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 34);
  sky.addColorStop(0, '#241a4d');
  sky.addColorStop(0.55, '#7a3b6e');
  sky.addColorStop(1, '#ff7e4d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 34);
  // Sun: low, warm, with a soft glow.
  const sunX = 1075;
  const sunY = 26;
  const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 70);
  glow.addColorStop(0, 'rgba(255,190,90,0.85)');
  glow.addColorStop(0.4, 'rgba(255,130,60,0.35)');
  glow.addColorStop(1, 'rgba(255,130,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 70, sunY - 70, 140, 140);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 17, 0, Math.PI * 2);
  ctx.fill();
  // Floodlight towers: masts at both top corners, heads glowing.
  for (const fx of [58, CANVAS_WIDTH - 58]) {
    ctx.strokeStyle = 'rgba(20,16,30,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx, 34);
    ctx.lineTo(fx, 6);
    ctx.stroke();
    const fg = ctx.createRadialGradient(fx, 8, 1, fx, 8, 34);
    fg.addColorStop(0, 'rgba(255,255,230,0.95)');
    fg.addColorStop(0.5, 'rgba(255,255,220,0.35)');
    fg.addColorStop(1, 'rgba(255,255,220,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(fx - 34, 0, 68, 42);
    ctx.fillStyle = '#fffbe8';
    ctx.fillRect(fx - 9, 2, 18, 7);
  }
}

function drawCrowd(ctx, match, time) {
  // Structured stands: a dark stand background, tiered rows of larger
  // dots with variation, a gap in the top stand where the scoreboard sits,
  // and fan banners in the bottom stand. They bounce harder the more
  // excited the crowd is (a goal sends excitement to 1).
  const bounce = 1 + match.crowdExcitement * 7;
  const colors = ['#f5d76e', '#e8e8e8', '#e07856', '#7fb3d5', '#f0a6c0', '#9b59b6'];
  // Stand backgrounds.
  ctx.fillStyle = '#1d1430';
  ctx.fillRect(0, 34, CANVAS_WIDTH, 62); // top stand, below the sky
  ctx.fillStyle = '#241a3d';
  ctx.fillRect(0, PITCH.bottom, CANVAS_WIDTH, CANVAS_HEIGHT - PITCH.bottom); // bottom stand
  // Tier separators.
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 64, CANVAS_WIDTH, 2);
  ctx.fillRect(0, PITCH.bottom + 44, CANVAS_WIDTH, 2);
  const dot = (x, y, i) => {
    const phase = (i * 0.7 + time * 3) % (Math.PI * 2);
    const lift = Math.abs(Math.sin(phase)) * bounce * match.crowdExcitement;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y - lift, 4.2, 0, Math.PI * 2);
    ctx.fill();
  };
  // Top stand: 3 rows, 84 per row — but never under the scoreboard.
  for (let row = 0; row < 3; row++) {
    const y = 46 + row * 15;
    for (let i = 0; i < 84; i++) {
      const x = 34 + i * 14.6;
      if (x > 396 && x < 884) continue; // scoreboard gap
      dot(x, y, row * 84 + i);
    }
  }
  // Bottom stand: 4 rows, 84 per row.
  for (let row = 0; row < 4; row++) {
    const y = PITCH.bottom + 14 + row * 15;
    for (let i = 0; i < 84; i++) {
      const x = 34 + i * 14.6;
      dot(x, y, 300 + row * 84 + i);
    }
  }
  // Fan banners in the bottom stand.
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.home.dark;
  roundRect(ctx, 60, CANVAS_HEIGHT - 22, 210, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CRIMSON FC  ·  SUNDOWN ARMY', 165, CANVAS_HEIGHT - 13);
  ctx.fillStyle = TEAMS.away.dark;
  roundRect(ctx, CANVAS_WIDTH - 270, CANVAS_HEIGHT - 22, 210, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('AZURE UNITED', CANVAS_WIDTH - 165, CANVAS_HEIGHT - 13);
}

function drawPitch(ctx) {
  // Mowing stripes, then every marked area: boundary, halfway line, centre
  // circle and spot, penalty boxes, six-yard boxes, arcs and corner arcs.
  // A warm rim of sundown light washes the top edge of the pitch.
  const width = PITCH.right - PITCH.left;
  const stripeWidth = width / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = STRIPES[i % 2];
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
  }
  const rim = ctx.createLinearGradient(0, PITCH.top, 0, PITCH.top + 46);
  rim.addColorStop(0, 'rgba(255,150,70,0.16)');
  rim.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(PITCH.left, PITCH.top, width, 46);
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
  const isKeeper = player.role === 'goalkeeper';
  const kit = isKeeper ? team.keeperKit : team.color;
  const kitDark = isKeeper ? '#8a6d00' : team.dark;
  // Long sundown shadow: the low sun throws shadows down-left.
  ctx.fillStyle = 'rgba(30,10,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(player.x - 9, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS * 1.45, PLAYER_RADIUS * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(player.x, player.y);
  // A lunging tackler or diving keeper stretches along their motion.
  const stretched = player.lungeTimer > 0 || player.diving;
  if (stretched) {
    ctx.rotate(player.faceAngle);
    ctx.scale(1.35, 0.75);
  }
  // Body: jersey disc, darker ring, lighter kit stripe across the chest,
  // facing tick, number. Keepers wear their distinct kit.
  ctx.fillStyle = kitDark;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_RADIUS + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  // Two-tone jersey shading: a light cap on the sun side.
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(2, -4, PLAYER_RADIUS * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // Kit stripe across the chest.
  ctx.strokeStyle = team.light;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-PLAYER_RADIUS * 0.62, 1);
  ctx.lineTo(PLAYER_RADIUS * 0.62, 1);
  ctx.stroke();
  ctx.restore();
  // Facing tick: a small triangle at the rim, pointing where the player faces.
  const fx = Math.cos(player.faceAngle);
  const fy = Math.sin(player.faceAngle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(player.x + fx * (PLAYER_RADIUS + 5), player.y + fy * (PLAYER_RADIUS + 5));
  ctx.lineTo(player.x + fx * (PLAYER_RADIUS - 1) - fy * 4, player.y + fy * (PLAYER_RADIUS - 1) + fx * 4);
  ctx.lineTo(player.x + fx * (PLAYER_RADIUS - 1) + fy * 4, player.y + fy * (PLAYER_RADIUS - 1) - fx * 4);
  ctx.closePath();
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

function drawBallTrail(ctx, match) {
  // A shot leaves a fading wake behind it.
  const trail = match.ballTrail;
  for (let i = 0; i < trail.length; i++) {
    const p = trail[i];
    const alpha = 0.4 * (1 - i / trail.length);
    const lift = p.height * 26;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y - lift, BALL_RADIUS * (0.7 - i * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, ball, match, time) {
  // A shot rises: the ball lifts off its shadow and grows slightly.
  const lift = ball.height * 26;
  const scale = 1 + ball.height * 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS - 1, BALL_RADIUS * (1 - ball.height * 0.3), BALL_RADIUS * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Net ripple: when the ball sits inside a goal net, ring it so the
  // "ball in the net" moment reads in a still frame.
  const inNet = (ball.x < PITCH.left || ball.x > PITCH.right)
    && ball.y > GOAL_MOUTH.top && ball.y < GOAL_MOUTH.bottom;
  if (inNet) {
    const ripple = 13 + Math.sin(time * 9) * 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ripple, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,77,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ripple + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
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
  // Stamina bar for the controlled player, under the scoreboard — kept
  // fully clear of the pitch edge (bar 68..80, label baseline 88, pitch 96).
  const player = match.controlled;
  if (player && (match.state === 'play' || match.state === 'kickoff')) {
    const barW = 200;
    const barX = (CANVAS_WIDTH - barW) / 2;
    const barY = boardY + 60;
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
    ctx.fillText(`STAMINA  #${player.number}  —  SHIFT to sprint`, CANVAS_WIDTH / 2, barY + 20);
  }
}

function drawEventsFeed(ctx, match) {
  // Broadcast-style events feed, bottom-left over the lower stand.
  if (!match.events.length) return;
  const lineH = 18;
  const pad = 10;
  const w = 360;
  const h = pad * 2 + match.events.length * lineH - 4;
  const x = 16;
  const y = Math.max(PITCH.bottom + 4, CANVAS_HEIGHT - h - 30);
  ctx.fillStyle = 'rgba(8,12,10,0.72)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE', x + pad, y + pad + 7);
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px Arial, sans-serif';
  for (let i = 0; i < match.events.length; i++) {
    ctx.globalAlpha = 1 - i * 0.3;
    ctx.fillText(match.events[i], x + pad + 42, y + pad + 7 + i * lineH);
  }
  ctx.globalAlpha = 1;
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
  // Sunset backdrop instead of a dimmed pitch: gradient sky, low sun,
  // floodlight glows, silhouette stands and a dark pitch at the bottom.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#1b1445');
  sky.addColorStop(0.42, '#7a3b6e');
  sky.addColorStop(0.62, '#ff7e4d');
  sky.addColorStop(0.72, '#feb47b');
  sky.addColorStop(0.74, '#122b18');
  sky.addColorStop(1, '#0d2113');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Big low sun with glow, off to the right so the centre column stays
  // dark enough for the title text.
  const sunX = 1040;
  const sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 320);
  glow.addColorStop(0, 'rgba(255,200,110,0.9)');
  glow.addColorStop(0.35, 'rgba(255,140,70,0.4)');
  glow.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 320, sunY - 320, 640, 640);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 74, 0, Math.PI * 2);
  ctx.fill();
  // Silhouette stands: dark band with tiny crowd dots, full width per row.
  ctx.fillStyle = 'rgba(16,10,34,0.85)';
  ctx.fillRect(0, 520, CANVAS_WIDTH, 90);
  const dotColors = ['#f5d76e', '#e8e8e8', '#e07856', '#7fb3d5'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = dotColors[(row * 120 + i) % dotColors.length];
      ctx.globalAlpha = 0.5 + ((row * 120 + i) % 3) * 0.2;
      ctx.beginPath();
      ctx.arc(20 + i * 10.4, 534 + row * 16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Floodlight glows at the corners.
  for (const fx of [80, CANVAS_WIDTH - 80]) {
    const fg = ctx.createRadialGradient(fx, 90, 2, fx, 90, 130);
    fg.addColorStop(0, 'rgba(255,255,230,0.8)');
    fg.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(fx - 130, 0, 260, 220);
  }
  // Title text over the sunset.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('MAKE.FUN  ·  BEST SOCCER GAME', CANVAS_WIDTH / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px Arial, sans-serif';
  ctx.fillText('SUNDOWN', CANVAS_WIDTH / 2, 285);
  ctx.fillText('KICKOFF', CANVAS_WIDTH / 2, 380);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  vs  ${TEAMS.away.name}`, CANVAS_WIDTH / 2, 470);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('You are Crimson FC — attack the right-hand goal. 2:00 on the clock.', CANVAS_WIDTH / 2, 640);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText('WASD / Arrows — move      SPACE — shoot      X — pass      C — tackle      Click — pass to spot', CANVAS_WIDTH / 2, 680);
  ctx.fillText('SHIFT — sprint (drains stamina)      P — pause      M — mute', CANVAS_WIDTH / 2, 708);
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = `rgba(255,217,77,${pulse})`;
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('Press ENTER to kick off', CANVAS_WIDTH / 2, 758);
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
  // Man of the match: top scorer, or the last shooter when nobody scored.
  let motm = null;
  let bestGoals = 0;
  for (const [key, goals] of Object.entries(match.scorerGoals)) {
    if (goals > bestGoals) { bestGoals = goals; motm = key; }
  }
  if (!motm && match.lastShooter) motm = `${match.lastShooter.team}#${match.lastShooter.number}`;
  if (motm) {
    const [teamKey, num] = motm.split('#');
    const team = teamKey === 'home' ? TEAMS.home : TEAMS.away;
    const goalsText = bestGoals > 0 ? ` — ${bestGoals} goal${bestGoals > 1 ? 's' : ''}` : '';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(`Man of the match: ${team.name} #${num}${goalsText}`, CANVAS_WIDTH / 2, 500);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Press ENTER for a rematch', CANVAS_WIDTH / 2, 556);
}

export function drawGame(ctx, match, time) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#122b18';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.save();
  // Screen shake on goals: a small random offset while shake is alive.
  if (match.shake > 0) {
    const mag = match.shake * 7;
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  drawSky(ctx, time);
  drawCrowd(ctx, match, time);
  drawPitch(ctx);
  drawGoals(ctx);
  const allPlayers = [...match.home.players, ...match.away.players];
  for (const player of allPlayers) {
    drawPlayer(ctx, player, player === match.controlled && match.state === 'play', time);
  }
  drawBallTrail(ctx, match);
  drawBall(ctx, match.ball, match, time);
  drawConfetti(ctx, match, time);
  drawScoreboard(ctx, match);
  drawEventsFeed(ctx, match);
  if (match.state === 'goal') drawGoalBanner(ctx, match);
  if (match.state === 'title') drawTitleScreen(ctx, match, time);
  if (match.state === 'fulltime') drawFullTimeScreen(ctx, match);
  ctx.restore();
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
