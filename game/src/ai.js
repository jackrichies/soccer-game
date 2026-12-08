// Opponent AI and goalkeepers: one clear job — decide where every
// computer-controlled player runs, and when the AI shoots or passes.

import { GOAL_MOUTH, KEEPER_DIVE_SPEED, PITCH, PLAYER_RADIUS } from './config.js';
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
  // (passer.team is the string 'home'/'away' — resolve direction from it.)
  const dir = passer.team === 'home' ? 1 : -1;
  const mates = match[passer.team].players.filter((p) => p !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const forward = (mate.x - passer.x) * dir;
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
  // NOTE: keeper.team is the string 'home'/'away', not the team object —
  // resolve the attack direction from it (using .attackDirection on the
  // string is undefined and poisons the keeper's position with NaN).
  const dir = keeper.team === 'home' ? 1 : -1;
  const ball = match.ball;
  const lineX = dir === 1
    ? PITCH.left + PLAYER_RADIUS + 6
    : PITCH.right - PLAYER_RADIUS - 6;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const ballThreat = Math.abs(ball.vx) > 240 && Math.sign(ball.vx) === -dir;
  const goalY = goalCenterY();
  const distToBall = Math.hypot(keeper.x - ball.x, keeper.y - ball.y);
  if (match.carrier === keeper) {
    // A keeper who catches the ball clears it upfield at once.
    const mate = choosePassTarget(match, keeper);
    if (mate) passBall(match, keeper, mate.x, mate.y);
    keeper.diveTargetY = null;
    keeper.diving = false;
    return;
  }
  // A hard incoming shot: commit ONCE to a dive line — the keeper guesses
  // where the ball will arrive, with error, instead of tracking it perfectly
  // (perfect tracking meant no shot ever scored: 0 goals from 163 shots).
  if (ballThreat && ballSpeed > 420 && keeper.diveTargetY == null) {
    const goalLineX = dir === 1 ? PITCH.left : PITCH.right;
    const t = Math.abs(ball.vx) > 1 ? (goalLineX - ball.x) / ball.vx : 0;
    const projectedY = ball.y + ball.vy * Math.max(0, t);
    keeper.diveTargetY = Math.max(GOAL_MOUTH.top + 12, Math.min(GOAL_MOUTH.bottom - 12,
      projectedY + (Math.random() - 0.5) * 50));
    keeper.diving = true;
  }
  if (keeper.diving && keeper.diveTargetY != null) {
    // INTERCEPT, don't chase: the ball (640px/s) outruns the keeper
    // (360px/s), and standing on the line leaves the keeper 27px behind the
    // crossing point in x alone — outside the 23px catch radius even with
    // perfect y. So the keeper goes to a point 40px in front of the line,
    // on the committed dive line, and waits for the ball to come to it.
    const goalLineX = dir === 1 ? PITCH.left : PITCH.right;
    moveToward(keeper, goalLineX + dir * 40, keeper.diveTargetY, KEEPER_DIVE_SPEED, dt);
    // End the dive once the danger is past.
    if (!ballThreat || ballSpeed < 200) { keeper.diveTargetY = null; keeper.diving = false; }
    return;
  }
  keeper.diving = false;
  // Rush out ONLY on a loose slow ball: charging a carrier strands the
  // keeper upfield, and the carrier just shoots or passes around it into an
  // empty net (that was most of the conceded goals). A carrier who dribbles
  // within 23px is tackled by the proximity steal anyway.
  if (!match.carrier && distToBall < 45 && ballSpeed < 300) {
    moveToward(keeper, ball.x, ball.y, 300, dt);
    return;
  }
  // Track the ball's height, slower than the ball — far-corner shots beat
  // it. Positioning also follows the ball's ANGLE: step out and toward the
  // near post when the ball is wide.
  const targetY = Math.max(GOAL_MOUTH.top + 10, Math.min(GOAL_MOUTH.bottom - 10, ball.y));
  const angleOut = Math.max(0, Math.min(1, Math.abs(ball.y - goalY) / 300));
  const targetX = lineX + dir * angleOut * 22;
  moveToward(keeper, targetX, targetY, 220, dt);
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
      // With the ball: drive at the goal, cut across the defender instead of
      // running a straight line, shoot inside 300px, try a long shot from
      // further out, pass if crowded (but not twice in a row — the ball
      // needs to be dribbled, not pinballed).
      player.passCooldown = Math.max(0, (player.passCooldown || 0) - dt);
      const distToGoal = Math.hypot(goalX - player.x, goalY - player.y);
      let nearestFoe = Infinity;
      for (const foe of match.home.players) {
        nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - player.x, foe.y - player.y));
      }
      if (distToGoal < 300) {
        shootBall(match, player, goalX, goalY + (Math.random() - 0.5) * 70, 640);
        continue;
      }
      if (distToGoal < 430 && nearestFoe > 70 && Math.random() < 0.012) {
        shootBall(match, player, goalX, goalY + (Math.random() - 0.5) * 90, 560);
        continue;
      }
      if (nearestFoe < 45 && player.passCooldown <= 0) {
        const mate = choosePassTarget(match, player);
        if (mate) {
          passBall(match, player, mate.x, mate.y);
          player.passCooldown = 1.2;
          continue;
        }
      }
      // Cut: flip the lateral offset every ~0.7s so the run zigzags across
      // the defender instead of beelining the goal.
      player.cutTimer = (player.cutTimer ?? 0.7) - dt;
      if (player.cutTimer <= 0) {
        player.cutTimer = 0.6 + Math.random() * 0.4;
        player.cutDir = (player.cutDir ?? 1) * -1;
      }
      const lateral = (player.cutDir ?? 1) * 70;
      moveToward(player, goalX, goalY + lateral, 225, dt);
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
