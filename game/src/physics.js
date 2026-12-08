// Ball and player physics: one clear job — move the ball, keep bodies on
// the pitch, and resolve dribbling, tackles and shots.

import {
  BALL_FREE_SECONDS, BALL_FRICTION, BALL_MAX_SPEED, BALL_RADIUS, DRIBBLE_OFFSET, GOAL_DEPTH,
  GOAL_MOUTH, PASS_POWER, PITCH, PLAYER_RADIUS, SHOOT_POWER, SHOOT_SPREAD,
  TACKLE_COOLDOWN_SECONDS,
} from './config.js';

export function clampSpeed(vx, vy, max) {
  const speed = Math.hypot(vx, vy);
  if (speed <= max) return [vx, vy];
  const scale = max / speed;
  return [vx * scale, vy * scale];
}

export function moveBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const decay = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }
}

export function keepBallInPitch(ball) {
  // Returns 'home' or 'away' when the ball crosses a goal line inside the
  // mouth, otherwise null. The ball bounces off every other boundary.
  const inMouth = ball.y > GOAL_MOUTH.top && ball.y < GOAL_MOUTH.bottom;
  if (ball.x < PITCH.left - GOAL_DEPTH) {
    if (inMouth && ball.x <= PITCH.left - GOAL_DEPTH) return 'away'; // away scores in the left goal
    ball.x = PITCH.left + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > PITCH.right + GOAL_DEPTH) {
    if (inMouth && ball.x >= PITCH.right + GOAL_DEPTH) return 'home'; // home scores in the right goal
    ball.x = PITCH.right - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  if (ball.x < PITCH.left + BALL_RADIUS && !inMouth) {
    ball.x = PITCH.left + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > PITCH.right - BALL_RADIUS && !inMouth) {
    ball.x = PITCH.right - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  if (ball.y < PITCH.top + BALL_RADIUS) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y > PITCH.bottom - BALL_RADIUS) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  return null;
}

export function keepPlayerInPitch(player) {
  player.x = Math.max(PITCH.left + PLAYER_RADIUS, Math.min(PITCH.right - PLAYER_RADIUS, player.x));
  player.y = Math.max(PITCH.top + PLAYER_RADIUS, Math.min(PITCH.bottom - PLAYER_RADIUS, player.y));
}

export function separatePlayers(players) {
  // Push overlapping players apart so the pack never collapses into one dot.
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2;
      if (dist > 0.01 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

export function nearestPlayerToBall(players, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const player of players) {
    const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (dist < bestDist) { bestDist = dist; best = player; }
  }
  return { player: best, distance: bestDist };
}

export function updatePossession(match, dt) {
  // The ball sticks to its carrier while dribbled; a nearby opponent with
  // a cooled-down tackle steals it. A loose ball is won by whoever touches it.
  // A fresh pass/shot is untouchable for BALL_FREE_SECONDS (see config).
  match.ballFreeTimer = Math.max(0, (match.ballFreeTimer || 0) - dt);
  const ball = match.ball;
  const all = [...match.home.players, ...match.away.players];
  if (match.carrier) {
    const carrier = match.carrier;
    const angle = carrier.faceAngle;
    ball.x = carrier.x + Math.cos(angle) * DRIBBLE_OFFSET;
    ball.y = carrier.y + Math.sin(angle) * DRIBBLE_OFFSET;
    ball.vx = 0;
    ball.vy = 0;
    carrier.tackleCooldown = Math.max(0, carrier.tackleCooldown - dt);
    for (const player of all) {
      if (player.team === carrier.team) continue;
      player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
      const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
      if (dist < PLAYER_RADIUS + BALL_RADIUS + 2 && player.tackleCooldown <= 0) {
        match.carrier = player;
        player.tackleCooldown = TACKLE_COOLDOWN_SECONDS;
        carrier.tackleCooldown = TACKLE_COOLDOWN_SECONDS;
        match.lastTouch = player.team;
        // A goalkeeper taking the ball off a shooter is a save, not a steal.
        return player.role === 'goalkeeper' ? 'save' : 'steal';
      }
    }
    return null;
  }
  if (match.ballFreeTimer > 0) return null; // fresh pass/shot: let it clear the scrum
  for (const player of all) {
    const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (dist < PLAYER_RADIUS + BALL_RADIUS + 2) {
      match.carrier = player;
      match.lastTouch = player.team;
      return 'pickup';
    }
  }
  return null;
}

export function shootBall(match, shooter, targetX, targetY, power) {
  const ball = match.ball;
  const angle = Math.atan2(targetY - ball.y, targetX - ball.x) + (Math.random() - 0.5) * SHOOT_SPREAD;
  const [vx, vy] = clampSpeed(Math.cos(angle) * power, Math.sin(angle) * power, BALL_MAX_SPEED);
  ball.vx = vx;
  ball.vy = vy;
  ball.height = 1; // a shot rises: the render lifts the ball and its shadow
  match.carrier = null;
  match.lastTouch = shooter.team;
  match.lastShooter = shooter; // man-of-the-match + events feed read this
  match.ballFreeTimer = BALL_FREE_SECONDS; // the shot must actually leave
  match.shots[shooter.team] += 1;
  return power / SHOOT_POWER;
}

export function passBall(match, passer, targetX, targetY) {
  const ball = match.ball;
  const angle = Math.atan2(targetY - ball.y, targetX - ball.x);
  const dist = Math.hypot(targetX - ball.x, targetY - ball.y);
  const power = Math.min(PASS_POWER, 260 + dist * 0.9);
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.height = 0;
  match.carrier = null;
  match.lastTouch = passer.team;
  match.ballFreeTimer = BALL_FREE_SECONDS; // the pass must actually leave
  match.passes[passer.team] += 1;
}

export function updateBallHeight(ball, dt) {
  // A rising shot arcs up and settles back down over about 0.7 seconds.
  if (ball.height > 0) {
    ball.height = Math.max(0, ball.height - dt / 0.7);
  }
}
