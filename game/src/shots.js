// Deterministic screenshot scenes: ?shot=title|play|goal|end arranges the
// match into a fixed, readable moment so the screenshots are real renders
// of the game's own code, taken the same way every time.

import { MATCH, PITCH } from './config.js';

export const SHOT_NAMES = ['title', 'play', 'goal', 'end'];

export function applyShot(game, name) {
  const { state } = game;
  if (name === 'title') {
    state.mode = 'title';
    return;
  }
  if (name === 'play') {
    // A lively mid-match frame: Sundown 1–0 up, the controlled striker
    // dribbling at the Harbor box with the clock running.
    state.mode = 'play';
    state.score = { home: 1, away: 0 };
    state.clock = 107; // 01:47 left
    state.ball.x = 880;
    state.ball.y = 330;
    state.ball.z = 0;
    state.ball.vx = 120;
    state.ball.vy = -40;
    state.ball.owner = null;
    const striker = state.players.find((p) => p.team.key === 'home' && p.role === 'FW');
    striker.x = 836;
    striker.y = 352;
    striker.vx = 60;
    striker.vy = -10;
    state.controlled = striker;
    const keeper = state.players.find((p) => p.team.key === 'away' && p.role === 'GK');
    keeper.x = PITCH.x + PITCH.width - 40;
    keeper.y = 350;
    const defender = state.players.find((p) => p.team.key === 'away' && p.role === 'DF');
    defender.x = 950;
    defender.y = 430;
    return;
  }
  if (name === 'goal') {
    // The moment after a Sundown goal: the banner, the confetti, the crowd
    // leaping, the scoreboard reading 2–1.
    state.mode = 'goal';
    state.score = { home: 2, away: 1 };
    state.clock = 64;
    state.goalTimer = MATCH.goalCelebrationSec * 0.55;
    state.excitement = 1;
    state.lastScorer = 'home';
    state.ball.x = PITCH.x + PITCH.width - 8;
    state.ball.y = PITCH.y + PITCH.height / 2;
    state.ball.vx = 0;
    state.ball.vy = 0;
    game.spawnConfetti(PITCH.x + PITCH.width - 60, PITCH.y + PITCH.height / 2);
    const scorer = state.players.find((p) => p.team.key === 'home' && p.role === 'FW');
    scorer.x = 900;
    scorer.y = 330;
    state.controlled = scorer;
    return;
  }
  if (name === 'end') {
    // Full time: the final scoreboard and the result banner.
    state.mode = 'fulltime';
    state.score = { home: 2, away: 1 };
    state.clock = 0;
    state.ball.x = PITCH.x + PITCH.width / 2;
    state.ball.y = PITCH.y + PITCH.height / 2;
  }
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  return SHOT_NAMES.includes(shot) ? shot : null;
}
