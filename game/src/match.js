// Match state: one clear job — the state machine (title, kickoff, play,
// goal, full time), the clock, the score, and who the human controls.

import {
  FORMATION, GOAL_CELEBRATION_SECONDS, GOAL_MOUTH, KICKOFF_COUNTDOWN_SECONDS,
  MATCH_SECONDS, PITCH, PLAYER_RADIUS, SHOOT_POWER, SPRINT_DRAIN, SPRINT_REGEN,
  TEAMS, WALK_SPEED, SPRINT_SPEED, LOW_STAMINA_SPEED,
} from './config.js';
import { driveHomeTeammates, driveOpponentTeam } from './ai.js';
import {
  keepBallInPitch, keepPlayerInPitch, moveBall, nearestPlayerToBall,
  passBall, separatePlayers, shootBall, updateBallHeight, updatePossession,
} from './physics.js';

export function createPlayer(team, slot, index) {
  const width = PITCH.right - PITCH.left;
  const height = PITCH.bottom - PITCH.top;
  const fromOwnGoal = slot.x * width;
  const x = team.attackDirection === 1
    ? PITCH.left + fromOwnGoal
    : PITCH.right - fromOwnGoal;
  const y = PITCH.top + slot.y * height;
  return {
    team: team.key,
    role: slot.role,
    number: index + 1,
    x, y,
    homeX: x, homeY: y,
    faceAngle: team.attackDirection === 1 ? 0 : Math.PI,
    stamina: 100,
    tackleCooldown: 0,
  };
}

export function createMatch() {
  const home = { ...TEAMS.home, players: FORMATION.map((slot, i) => createPlayer(TEAMS.home, slot, i)) };
  const away = { ...TEAMS.away, players: FORMATION.map((slot, i) => createPlayer(TEAMS.away, slot, i)) };
  return {
    state: 'title', // title | kickoff | play | goal | fulltime
    paused: false,
    home, away,
    ball: { x: (PITCH.left + PITCH.right) / 2, y: (PITCH.top + PITCH.bottom) / 2, vx: 0, vy: 0, height: 0 },
    carrier: null,
    lastTouch: 'home',
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    stateTimer: 0,
    goalScorer: null, // 'home' | 'away' | null, set during the goal celebration
    goalFlash: 0, // 0..1, drives the crowd bounce and banner
    crowdExcitement: 0.15,
    controlled: home.players[3],
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    possession: { home: 0, away: 0 },
    winner: null, // 'home' | 'away' | 'draw', set at full time
  };
}

export function resetPositions(match, kickoffTeam) {
  for (const team of [match.home, match.away]) {
    for (const player of team.players) {
      player.x = player.homeX;
      player.y = player.homeY;
      player.faceAngle = team.attackDirection === 1 ? 0 : Math.PI;
      player.tackleCooldown = 0;
    }
  }
  match.ball.x = (PITCH.left + PITCH.right) / 2;
  match.ball.y = (PITCH.top + PITCH.bottom) / 2;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.height = 0;
  match.carrier = kickoffTeam === 'home' ? match.home.players[3] : match.away.players[3];
  match.lastTouch = kickoffTeam;
  match.controlled = match.home.players[3];
}

export function startKickoff(match, kickoffTeam) {
  resetPositions(match, kickoffTeam);
  match.state = 'kickoff';
  match.stateTimer = KICKOFF_COUNTDOWN_SECONDS;
}

export function startMatch(match) {
  match.score = { home: 0, away: 0 };
  match.clock = MATCH_SECONDS;
  match.shots = { home: 0, away: 0 };
  match.passes = { home: 0, away: 0 };
  match.possession = { home: 0, away: 0 };
  match.winner = null;
  match.goalScorer = null;
  for (const team of [match.home, match.away]) {
    for (const player of team.players) player.stamina = 100;
  }
  startKickoff(match, 'home');
}

export function endMatch(match) {
  match.state = 'fulltime';
  match.stateTimer = 0;
  match.carrier = null;
  match.winner = match.score.home > match.score.away ? 'home'
    : match.score.away > match.score.home ? 'away' : 'draw';
}

function switchControlToBall(match) {
  // The human always controls the home player nearest the ball.
  const { player } = nearestPlayerToBall(match.home.players, match.ball);
  if (player && player.role !== 'goalkeeper') match.controlled = player;
}

function moveControlledPlayer(match, input, dt) {
  const player = match.controlled;
  if (!player) return;
  const sprinting = input.sprint && player.stamina > 1 && (input.moveX !== 0 || input.moveY !== 0);
  if (sprinting) player.stamina = Math.max(0, player.stamina - SPRINT_DRAIN * dt);
  else player.stamina = Math.min(100, player.stamina + SPRINT_REGEN * dt);
  let speed = sprinting ? SPRINT_SPEED : WALK_SPEED;
  if (player.stamina < 25) speed *= LOW_STAMINA_SPEED;
  if (match.carrier === player) speed *= 0.86; // dribbling is slower than running
  player.x += input.moveX * speed * dt;
  player.y += input.moveY * speed * dt;
  if (input.moveX !== 0 || input.moveY !== 0) {
    player.faceAngle = Math.atan2(input.moveY, input.moveX);
  }
  keepPlayerInPitch(player);
}

function controlledPlayerActs(match, input, sounds) {
  const player = match.controlled;
  const shoot = input.consumeShoot();
  const pass = input.consumePass();
  const click = input.consumeClick();
  if (!player || match.carrier !== player) return;
  if (shoot) {
    const goalX = player.team === 'home' ? PITCH.right : PITCH.left;
    const goalY = (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2;
    const power = shootBall(match, player, goalX, goalY + (Math.random() - 0.5) * 80, SHOOT_POWER);
    sounds.kick(power);
  } else if (pass) {
    // Pass to the teammate best placed ahead of the ball.
    const mates = match.home.players.filter((p) => p !== player && p.role !== 'goalkeeper');
    let best = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      const forward = (mate.x - player.x) * 1;
      const dist = Math.hypot(mate.x - player.x, mate.y - player.y);
      const score = forward - dist * 0.4;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    if (best) {
      passBall(match, player, best.x, best.y);
      sounds.kick(0.4);
    }
  } else if (click) {
    // Mouse click: pass toward the clicked spot on the pitch.
    passBall(match, player, click.x, click.y);
    sounds.kick(0.4);
  }
}

export function updateMatch(match, input, sounds, dt) {
  // The title and full-time screens wait for Enter; the match itself runs
  // only in kickoff / play / goal states and never while paused.
  if (input.consumeMute()) sounds.toggleMute();
  if (input.consumePause() && (match.state === 'play' || match.state === 'kickoff')) {
    match.paused = !match.paused;
  }
  if (match.state === 'title') {
    if (input.consumeStart()) startMatch(match);
    return;
  }
  if (match.state === 'fulltime') {
    if (input.consumeStart()) startMatch(match);
    return;
  }
  if (match.paused) return;

  match.goalFlash = Math.max(0, match.goalFlash - dt * 0.5);
  match.crowdExcitement = Math.max(0.12, match.crowdExcitement - dt * 0.08);

  if (match.state === 'kickoff') {
    match.stateTimer -= dt;
    if (match.stateTimer <= 0) {
      match.state = 'play';
      sounds.whistle(1);
    }
    return;
  }

  if (match.state === 'goal') {
    match.stateTimer -= dt;
    if (match.stateTimer <= 0) {
      match.goalScorer = null;
      if (match.clock <= 0) endMatch(match);
      else startKickoff(match, match.lastTouch === 'home' ? 'away' : 'home');
    }
    return;
  }

  // state === 'play'
  match.clock = Math.max(0, match.clock - dt);
  if (match.carrier) match.possession[match.carrier.team] += dt;

  switchControlToBall(match);
  moveControlledPlayer(match, input, dt);
  controlledPlayerActs(match, input, sounds);
  driveHomeTeammates(match, match.controlled, dt);
  driveOpponentTeam(match, dt);

  const allPlayers = [...match.home.players, ...match.away.players];
  separatePlayers(allPlayers);
  for (const player of allPlayers) keepPlayerInPitch(player);

  const event = updatePossession(match, dt);
  if (event === 'steal' || event === 'pickup') switchControlToBall(match);
  if (!match.carrier) {
    moveBall(match.ball, dt);
    updateBallHeight(match.ball, dt);
  }

  const scorer = keepBallInPitch(match.ball);
  if (scorer) {
    match.score[scorer] += 1;
    match.goalScorer = scorer;
    match.goalFlash = 1;
    match.crowdExcitement = 1;
    match.state = 'goal';
    match.stateTimer = GOAL_CELEBRATION_SECONDS;
    match.carrier = null;
    sounds.whistle(2);
    sounds.startCheer();
    return;
  }

  if (match.clock <= 0) {
    sounds.whistle(1);
    endMatch(match);
  }
}
