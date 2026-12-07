// Sundown Strikers — entry point and match state machine.
// One file, one job: own the loop, the states and the scoring; the rules of
// movement, AI and drawing live in their own files.

import { AI, BALL, MATCH, PITCH, PLAYER, TEAMS, VIEW, mulberry32 } from './config.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { choosePassTarget, passTo, updateGoalkeeper, updateOutfieldAI } from './ai.js';
import {
  carryBall,
  kickBall,
  makeBall,
  makePlayer,
  movePlayer,
  separatePlayers,
  stepBall,
  trySave,
  tryTackle,
  tryTrap,
} from './physics.js';
import {
  drawBall,
  drawBanner,
  drawCrowd,
  drawFullTime,
  drawHints,
  drawParticles,
  drawPaused,
  drawPitch,
  drawPlayer,
  drawScoreboard,
  drawTitle,
} from './render.js';
import { applyShot, shotFromUrl } from './shots.js';

const CONFETTI_COLORS = ['#f59e0b', '#fde047', '#ffffff', '#14b8a6', '#f472b6', '#60a5fa'];

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sfx = new SoundFX();
    this.random = mulberry32(20261207);
    this.time = 0;
    this.particles = [];
    this.resetMatch();
    this.mode = 'title';
    this.shotMode = shotFromUrl();
    if (this.shotMode) applyShot(this, this.shotMode);
  }

  resetMatch() {
    this.state = {
      mode: 'title',
      score: { home: 0, away: 0 },
      clock: MATCH.durationSec,
      goalTimer: 0,
      countdownTimer: 0,
      excitement: 0,
      lastScorer: null,
      stats: { shots: 0, saves: 0 }, // match totals, for the full-time screen
      ball: makeBall(),
      players: [],
      controlled: null,
    };
    const homeSpots = [
      [PITCH.x + 46, PITCH.y + PITCH.height / 2],
      [PITCH.x + 300, PITCH.y + 130],
      [PITCH.x + 300, PITCH.y + PITCH.height - 130],
      [PITCH.x + 520, PITCH.y + PITCH.height / 2],
      [PITCH.x + 700, PITCH.y + PITCH.height / 2],
    ];
    const awaySpots = homeSpots.map(([x, y]) => [
      PITCH.x + PITCH.width - (x - PITCH.x),
      y,
    ]);
    for (let i = 0; i < 5; i++) {
      this.state.players.push(
        makePlayer('home', i, homeSpots[i][0], homeSpots[i][1], TEAMS.home.skin[i]),
      );
      this.state.players.push(
        makePlayer('away', i, awaySpots[i][0], awaySpots[i][1], TEAMS.away.skin[i]),
      );
    }
    this.kickoff('home');
  }

  // Put everyone back on their formation spots for a kickoff.
  kickoff(team) {
    const { ball, players } = this.state;
    ball.x = PITCH.x + PITCH.width / 2;
    ball.y = PITCH.y + PITCH.height / 2;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.owner = null;
    ball.lastTouch = null;
    for (const p of players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.stamina = Math.max(p.stamina, 60);
    }
    const taker = players.find((p) => p.team.key === team && p.role === 'FW');
    taker.x = ball.x - 24 * (team === 'home' ? 1 : -1);
    taker.y = ball.y;
    ball.owner = taker;
    this.state.controlled = team === 'home' ? taker : null;
    this.pickControlled();
  }

  // The player on the home team closest to the ball becomes the controlled one.
  pickControlled() {
    const { ball, players } = this.state;
    const home = players.filter((p) => p.team.key === 'home' && p.role !== 'GK');
    home.sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    this.state.controlled = home[0] || null;
  }

  spawnConfetti(x, y) {
    for (let i = 0; i < 130; i++) {
      this.particles.push({
        x: x + (this.random() - 0.5) * 120,
        y: y + (this.random() - 0.5) * 90,
        vx: (this.random() - 0.5) * 260,
        vy: -this.random() * 320 - 40,
        life: 1.6 + this.random() * 0.9,
        maxLife: 2.5,
        color: CONFETTI_COLORS[Math.floor(this.random() * CONFETTI_COLORS.length)],
      });
    }
  }

  onGoal(scoringTeam) {
    const { state } = this;
    state.score[scoringTeam] += 1;
    state.lastScorer = scoringTeam;
    state.mode = 'goal';
    state.goalTimer = MATCH.goalCelebrationSec;
    state.excitement = 1;
    this.spawnConfetti(
      scoringTeam === 'home' ? PITCH.x + PITCH.width - 60 : PITCH.x + 60,
      PITCH.y + PITCH.height / 2,
    );
    this.sfx.horn();
    this.sfx.cheer(true);
    this.sfx.whistle(false);
  }

  update(dt) {
    const { state, input } = this;
    this.time += dt;
    this.sfx.ensure();

    // Particles and crowd excitement decay on their own clock.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    state.excitement = Math.max(0, state.excitement - dt * 0.35);

    if (input.pressed('m')) this.sfx.muted = !this.sfx.muted;

    if (state.mode === 'title') {
      if (input.pressed('Enter') || input.mouse.clicked) {
        this.sfx.click();
        this.sfx.whistle(false);
        state.mode = 'countdown';
        state.countdownTimer = MATCH.kickoffCountdownSec;
      }
      return;
    }
    if (state.mode === 'fulltime') {
      if (input.pressed('r') || input.pressed('Enter')) {
        this.resetMatch();
        state.mode = 'countdown';
        state.countdownTimer = MATCH.kickoffCountdownSec;
      }
      return;
    }
    if (input.pressed('p') && (state.mode === 'play' || state.mode === 'paused')) {
      state.mode = state.mode === 'play' ? 'paused' : 'play';
      this.sfx.click();
      return;
    }
    if (state.mode === 'paused') return;
    if (input.pressed('r')) {
      this.resetMatch();
      state.mode = 'countdown';
      state.countdownTimer = MATCH.kickoffCountdownSec;
      return;
    }

    if (state.mode === 'countdown') {
      state.countdownTimer -= dt;
      if (state.countdownTimer <= 0) state.mode = 'play';
      return;
    }

    if (state.mode === 'goal') {
      state.goalTimer -= dt;
      if (state.goalTimer <= 0) {
        // The conceding team restarts from the centre.
        this.kickoff(state.lastScorer === 'home' ? 'away' : 'home');
        state.mode = 'countdown';
        state.countdownTimer = MATCH.kickoffCountdownSec;
      }
      return;
    }

    // --- play ---
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.mode = 'fulltime';
      this.sfx.whistle(true);
      this.sfx.cheer(state.score.home !== state.score.away);
      return;
    }

    const { ball, players } = state;
    const home = players.filter((p) => p.team.key === 'home');
    const away = players.filter((p) => p.team.key === 'away');

    // The controlled player follows the keyboard; everyone else follows AI.
    this.pickControlled();
    const controlled = state.controlled;
    if (controlled) {
      const move = input.moveVector();
      const sprinting = input.held('Shift');
      movePlayer(controlled, move.x, move.y, dt, sprinting);
      if (ball.owner === controlled) {
        if (input.pressed(' ')) {
          const target = choosePassTarget(controlled, home, away);
          if (target) {
            passTo(ball, controlled, target);
            this.sfx.pass();
          }
        }
        if (input.mouse.clicked || input.pressed('k')) {
          const goalX = PITCH.x + PITCH.width;
          const goalY = this.input.mouse.y || PITCH.y + PITCH.height / 2;
          state.stats.shots += 1;
          kickBall(ball, controlled, goalX, goalY, BALL.shootSpeed, BALL.shotRise);
          this.sfx.kick(1);
        }
      } else if (input.pressed('x') || input.pressed('j')) {
        if (tryTackle(ball, controlled, players)) this.sfx.kick(0.6);
      }
    }

    // AI: teammates, opponents and both keepers.
    for (const p of players) {
      if (p === controlled) continue;
      if (p.role === 'GK') {
        const mates = p.team.key === 'home' ? home : away;
        updateGoalkeeper(p, ball, mates, dt, this.random);
      } else {
        const mates = p.team.key === 'home' ? home : away;
        const foes = p.team.key === 'home' ? away : home;
        const action = updateOutfieldAI(p, ball, mates, foes, dt, this.random);
        if (action === 'shoot') {
          state.stats.shots += 1;
          this.sfx.kick(0.9);
        }
      }
    }

    // The ball: carried, trapped, or rolling free.
    if (ball.owner) {
      carryBall(ball, ball.owner);
    } else {
      for (const p of players) {
        if (tryTrap(ball, p)) {
          if (p.team.key === 'away') this.sfx.pass();
          break;
        }
      }
      if (!ball.owner) {
        for (const gk of players.filter((p) => p.role === 'GK')) {
          if (trySave(ball, gk, this.random)) {
            state.stats.saves += 1;
            this.sfx.bounce();
            break;
          }
        }
        const scored = stepBall(ball, dt);
        if (scored === 'post') this.sfx.bounce();
        if (scored === 'home' || scored === 'away') this.onGoal(scored);
      }
    }
    separatePlayers(players);
  }

  render() {
    const { ctx, state } = this;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawPitch(ctx, this.time);
    const showCrowdJump = state.mode === 'goal' ? state.excitement : 0;
    drawCrowd(ctx, this.time, showCrowdJump);
    // Players, sorted so lower ones draw in front.
    const ordered = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of ordered) {
      drawPlayer(ctx, p, p === state.controlled, this.time);
    }
    drawBall(ctx, state.ball);
    drawParticles(ctx, this.particles);
    drawScoreboard(ctx, state.score, state.clock, state.mode);
    drawHints(ctx, state.mode);
    if (state.mode === 'title') drawTitle(ctx, this.time);
    if (state.mode === 'countdown') {
      drawBanner(ctx, Math.ceil(state.countdownTimer) > 0 ? String(Math.ceil(state.countdownTimer)) : 'KICK OFF', '', this.time);
    }
    if (state.mode === 'goal') {
      const teamName = state.lastScorer === 'home' ? 'SUNDOWN' : 'HARBOR';
      drawBanner(ctx, 'GOAL!', `${teamName} score — ${state.score.home} : ${state.score.away}`, this.time);
    }
    if (state.mode === 'fulltime') drawFullTime(ctx, state.score, this.time);
    if (state.mode === 'paused') drawPaused(ctx);
    this.input.endFrame();
  }

  frame(now) {
    const dt = Math.min(0.05, (now - (this._last ?? now)) / 1000 || 0.016);
    this._last = now;
    if (!this.shotMode) this.update(dt);
    else if (this.shotMode === 'title') this.time += dt;
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }
}

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const game = new Game(canvas);
  window.__game = game; // for play-testing from the browser console
  // The aria status line mirrors the score for screen readers.
  const status = document.getElementById('status');
  const announce = () => {
    const s = game.state;
    status.textContent = `Sundown ${s.score.home}, Harbor ${s.score.away}, ${Math.ceil(s.clock)} seconds left, ${s.mode}.`;
  };
  setInterval(announce, 1000);
  requestAnimationFrame((t) => game.frame(t));
}

boot();
