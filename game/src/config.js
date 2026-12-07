// Sundown Strikers — tuning constants.
// One file, one job: every number the game balances on lives here so the
// other files read intent, not magic numbers.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the stands; the crowd rings it on all four sides.
export const PITCH = {
  x: 120,
  y: 96,
  width: 1040,
  height: 528,
  goalMouth: 150, // height of the goal opening, centred on the pitch
  goalDepth: 26, // how far the net sticks out past the goal line
  lineWidth: 3,
};

export const MATCH = {
  durationSec: 180, // one 3-minute half; the clock ending ends the match
  goalCelebrationSec: 3.2,
  kickoffCountdownSec: 1.2,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'SUNDOWN',
    short: 'SUN',
    shirt: '#f59e0b',
    shirtDark: '#b45309',
    shorts: '#1e293b',
    socks: '#fbbf24',
    skin: ['#8d5524', '#c68642', '#e0ac69', '#f1c27d'],
    attackDir: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'HARBOR',
    short: 'HAR',
    shirt: '#14b8a6',
    shirtDark: '#0f766e',
    shorts: '#f8fafc',
    socks: '#2dd4bf',
    skin: ['#6b4226', '#a0663a', '#d9a066', '#f1c27d'],
    attackDir: -1, // attacks the left-hand goal
  },
};

export const BALL = {
  radius: 9,
  friction: 0.985, // per physics step at 60 Hz
  wallBounce: 0.62,
  maxSpeed: 980,
  passSpeed: 560,
  shootSpeed: 820,
  shotRise: 300, // upward velocity that makes a shot visibly rise
  trapRadius: 20,
  trapMaxSpeed: 430,
};

export const PLAYER = {
  radius: 15,
  accel: 1500,
  maxSpeed: 232,
  sprintSpeed: 305,
  sprintDrain: 34, // stamina per second while sprinting
  sprintRegen: 16, // stamina per second while not sprinting
  tackleRange: 30,
  tackleCooldownSec: 1.1,
  tackleLunge: 380,
  kickPower: 700,
};

export const AI = {
  pressRadius: 240, // an opponent inside this of the carrier presses
  supportSpread: 150, // how far teammates spread from their formation spot
  goalkeeperReaction: 0.12, // seconds before the keeper reacts to a shot
  passLead: 0.35, // seconds of lead a pass gives its receiver
};

// Deterministic random numbers, so a screenshot scene replays identically.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
