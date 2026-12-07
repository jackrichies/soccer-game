// Opponent AI and goalkeepers: one clear job — decide where every
// computer-controlled player runs, and when the AI shoots or passes.

import { GOAL_MOUTH, PITCH, PLAYER_RADIUS } from './config.js';
import { nearestPlayerToBall, passBall, shootBall } from './physics.js';

function moveToward(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return;
  const step = Math.min(dist, speed * dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.faceAngle = Math.atan2(dy, dx);
}

function goalCenterX(team) {
  return team.attackDirection === 1 ? PITCH.right : PITCH.left;
}

function goalCenterY() {
  return (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2;
}

function choosePassTarget(match, passer) {
  // The teammate furthest upfield who is not tightly marked.
  const mates = match[passer.team].players.filter((p) => p !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const forward = (mate.x - passer.x) * passer.team.attackDirection;
    let nearestFoe = Infinity;
    const foes = passer.team === 'home' ? match.away.players : match.home.players;
    for (const foe of foes) nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    const score = forward * 1.2 + nearestFoe * 0.8;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

export function driveGoalkeeper(match, keeper, dt) {
  // Hold the line, track the ball's height, and rush out on a slow ball.
  const ball = match.ball;
  const lineX = keeper.team.attackDirection === 1
    ? PITCH.left + PLAYER_RADIUS + 6
    : PITCH.right - PLAYER_RADIUS - 6;
  const ballThreat = Math.abs(ball.vx) > 240 && Math.sign(ball.vx) === -keeper.team.attackDirection;
  const targetY = Math.max(GOAL_MOUTH.top + 10, Math.min(GOAL_MOUTH.bottom - 10, ball.y));
  let targetX = lineX;
  if (ballThreat) targetX = lineX + keeper.team.attackDirection * 26;
  const distToBall = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
  if (match.carrier === keeper) {
    // A keeper who catches the ball clears it upfield at once.
    const mate = choosePassTarget(match, keeper);
    if (mate) passBall(match, keeper, mate.x, mate.y);
    return;
  }
  if (distToBall < PLAYER_RADIUS + 26 && Math.hypot(ball.vx, ball.vy) < 300) {
    moveToward(keeper, ball.x, ball.y, 300, dt);
    return;
  }
  moveToward(keeper, targetX, targetY, 235, dt);
}

export function driveOpponentTeam(match, dt) {
  // Azure United: press the ball, dribble upfield, shoot in range, pass out
  // of trouble. The two nearest outfielders chase; the rest hold a shape.
  const away = match.away;
  const ball = match.ball;
  const { player: nearest } = nearestPlayerToBall(away.players, ball);
  const goalX = goalCenterX(away);
  const goalY = goalCenterY();

  for (const player of away.players) {
    if (player.role === 'goalkeeper') { driveGoalkeeper(match, player, dt); continue; }
    const distToBall = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (match.carrier === player) {
      // With the ball: drive at the goal, shoot inside 300px, pass if crowded.
      const distToGoal = Math.hypot(goalX - player.x, goalY - player.y);
      let nearestFoe = Infinity;
      for (const foe of match.home.players) {
        nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - player.x, foe.y - player.y));
      }
      if (distToGoal < 300) {
        shootBall(match, player, goalX, goalY + (Math.random() - 0.5) * 70, 640);
        continue;
      }
      if (nearestFoe < 55) {
        const mate = choosePassTarget(match, player);
        if (mate) { passBall(match, player, mate.x, mate.y); continue; }
      }
      moveToward(player, goalX, goalY + (player.y < goalY ? -40 : 40), 225, dt);
    } else if (player === nearest) {
      // Nearest outfielder presses the ball carrier.
      moveToward(player, ball.x, ball.y, 235, dt);
    } else {
      // The rest hold a midfield shape, shifted toward the ball.
      const homeGoalX = PITCH.left;
      const shapeX = homeGoalX + (PITCH.right - homeGoalX) * (0.35 + 0.3 * (ball.x - PITCH.left) / (PITCH.right - PITCH.left));
      const laneY = player.homeY;
      const targetY = laneY + (ball.y - laneY) * 0.35;
      moveToward(player, shapeX + (player.role === 'forward' ? 90 : 0), targetY, 175, dt);
    }
  }
}

export function driveHomeTeammates(match, controlled, dt) {
  // Crimson's AI teammates: support the controlled player, mark up when the
  // away side has the ball, and never steal the controlled player's job.
  const home = match.home;
  const ball = match.ball;
  for (const player of home.players) {
    if (player === controlled) continue;
    if (player.role === 'goalkeeper') { driveGoalkeeper(match, player, dt); continue; }
    if (match.carrier && match.carrier.team === 'away') {
      // Defending: the nearest teammate presses, the rest fall back to shape.
      const { player: nearest } = nearestPlayerToBall(
        home.players.filter((p) => p !== controlled && p.role !== 'goalkeeper'), ball,
      );
      if (player === nearest) {
        moveToward(player, ball.x, ball.y, 225, dt);
      } else {
        moveToward(player, player.homeX - 40, player.homeY, 170, dt);
      }
    } else if (match.carrier === controlled || (match.carrier && match.carrier.team === 'home')) {
      // Attacking: spread out ahead of the ball for a passing lane.
      const ahead = controlled ? controlled.x + 130 : ball.x + 130;
      const targetX = Math.min(PITCH.right - 60, Math.max(player.homeX, ahead));
      moveToward(player, targetX, player.homeY + (ball.y - player.homeY) * 0.25, 180, dt);
    } else {
      // Loose ball: drift toward it, but leave the chase to the controlled player.
      moveToward(player, player.homeX + 60, player.homeY, 150, dt);
    }
  }
}
