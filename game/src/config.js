// Sundown Kickoff — configuration: pitch, teams, match length, tuning.
// One clear job: every number the game balances on lives here.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The pitch rectangle, in canvas pixels. Crowd stands sit outside it.
export const PITCH = { left: 96, top: 96, right: 1184, bottom: 704 };
export const GOAL_MOUTH = { top: 325, bottom: 475 }; // goal mouth height: 150px
export const GOAL_DEPTH = 26;

export const MATCH_SECONDS = 120; // a 2:00 match
export const GOAL_CELEBRATION_SECONDS = 2.4;
export const KICKOFF_COUNTDOWN_SECONDS = 0.9;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;
export const WALK_SPEED = 195; // px per second
export const SPRINT_SPEED = 285; // px per second
export const SPRINT_DRAIN = 34; // stamina per second while sprinting
export const SPRINT_REGEN = 16; // stamina per second while not sprinting
export const LOW_STAMINA_SPEED = 0.82; // speed factor below 25 stamina

export const BALL_FRICTION = 0.55; // ball speed lost per second (exponential)
export const BALL_MAX_SPEED = 760;
export const DRIBBLE_OFFSET = 20; // ball sits this far ahead of its carrier
export const SHOOT_POWER = 640;
export const SHOOT_SPREAD = 0.16; // radians of aim error on a shot
export const PASS_POWER = 430;
export const TACKLE_COOLDOWN_SECONDS = 0.9;
export const BALL_FREE_SECONDS = 0.05; // after a pass/shot nobody can touch
// the ball for this long — without it the passer instantly re-catches their
// own pass (the ball starts 20px from their feet, inside the 23px pickup
// radius) and no pass or shot ever leaves. 0.05s lets the ball travel
// ~32px on a shot (~21px on a pass): clear of the passer and of the
// pressing defender, but the keeper can still intercept before the line.
// (0.3s was an automatic goal from inside 260px: 192px of free travel.
// 0.12s still let close-range shots sail past the keeper: from 60px out
// the ball reaches the net in 0.09s, inside the window. No window at all
// let the pressing defender block every shot.)
export const TACKLE_LUNGE_SPEED = 540; // px/s burst on a deliberate tackle
export const TACKLE_LUNGE_SECONDS = 0.18; // how long the lunge lasts
export const TACKLE_RECHARGE_SECONDS = 1.2; // cooldown between tackles
export const KEEPER_DIVE_SPEED = 420; // keeper rush speed on an incoming shot

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Crimson FC',
    short: 'CRI',
    color: '#d7263d',
    dark: '#8f1626',
    light: '#ff5a6e',
    attackDirection: 1, // attacks the right-hand goal
    kits: ['#d7263d', '#b31d31', '#e0394f', '#c22438', '#d7263d'],
    keeperKit: '#facc15', // keepers wear a distinct kit so they read at a glance
  },
  away: {
    key: 'away',
    name: 'Azure United',
    short: 'AZU',
    color: '#2563eb',
    dark: '#173a8a',
    light: '#5b8cff',
    attackDirection: -1, // attacks the left-hand goal
    kits: ['#2563eb', '#1d4ed8', '#3b82f6', '#1e40af', '#2563eb'],
    keeperKit: '#22c55e',
  },
};

// Formation slots as fractions of the pitch, from each team's own goal.
// [x, y] with x measured from the goal the team defends.
export const FORMATION = [
  { role: 'goalkeeper', x: 0.045, y: 0.5 },
  { role: 'defender', x: 0.26, y: 0.28 },
  { role: 'defender', x: 0.26, y: 0.72 },
  { role: 'forward', x: 0.52, y: 0.32 },
  { role: 'forward', x: 0.52, y: 0.68 },
];
