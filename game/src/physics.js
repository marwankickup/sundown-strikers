// Ball and player physics: movement, friction, walls, goals and tackles.
// Pure functions over plain state — no drawing, no input, no sound.

import { BALL, PITCH, PLAYER, TEAMS } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    z: 0, // height above the grass; a shot rises, then falls back
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null, // the player currently trapping the ball, or null
    lastTouch: null,
    spin: 0,
  };
}

export function makePlayer(team, index, x, y, skin) {
  // `team` arrives as a key ('home'/'away'); store the team's definition
  // from TEAMS so player.team.attackDir, .name and .shirt all resolve.
  const teamDef = typeof team === 'string' ? TEAMS[team] : team;
  return {
    team: teamDef,
    index,
    number: index + 1,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: teamDef.attackDir,
    stamina: 100,
    tackleTimer: 0,
    tackleCooldown: 0,
    saveCooldown: 0,
    role: index === 0 ? 'GK' : index <= 2 ? 'DF' : index === 3 ? 'MF' : 'FW',
    skin,
    homeX: x,
    homeY: y,
    gkHold: 0, // seconds the keeper has held the ball before playing out
  };
}

// Keep a player inside the pitch (goalkeepers may step a little behind the
// line, into the goal mouth, to collect a slow ball).
export function clampToPitch(player) {
  const margin = PLAYER.radius;
  player.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.width - margin, player.x));
  player.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.height - margin, player.y));
}

// Accelerate a player toward a direction, capped at their current top speed.
export function movePlayer(player, dirX, dirY, dt, sprinting) {
  const top = sprinting && player.stamina > 1 ? PLAYER.sprintSpeed : PLAYER.maxSpeed;
  player.vx += dirX * PLAYER.accel * dt;
  player.vy += dirY * PLAYER.accel * dt;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > top) {
    player.vx = (player.vx / speed) * top;
    player.vy = (player.vy / speed) * top;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  // Friction so players stop when no input is held.
  player.vx *= 0.86;
  player.vy *= 0.86;
  if (dirX !== 0 || dirY !== 0) player.facing = dirX !== 0 ? Math.sign(dirX) : player.facing;
  if (sprinting && speed > 40) {
    player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + PLAYER.sprintRegen * dt);
  }
  if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
  if (player.tackleTimer > 0) player.tackleTimer -= dt;
  if (player.saveCooldown > 0) player.saveCooldown -= dt;
  clampToPitch(player);
}

// Push two overlapping players apart so the pack never collapses into one dot.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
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

function goalMouthTop() {
  return PITCH.y + (PITCH.height - PITCH.goalMouth) / 2;
}

function goalMouthBottom() {
  return goalMouthTop() + PITCH.goalMouth;
}

// Step the ball one frame. Returns 'home' | 'away' | 'post' | null:
// which goal was scored, or a post hit, if either happened.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Height: a rising shot climbs, gravity pulls it back to the grass.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  const top = PITCH.y + BALL.radius;
  const bottom = PITCH.y + PITCH.height - BALL.radius;
  const left = PITCH.x + BALL.radius;
  const right = PITCH.x + PITCH.width - BALL.radius;
  const mouthTop = goalMouthTop();
  const mouthBottom = goalMouthBottom();
  const inMouth = ball.y > mouthTop && ball.y < mouthBottom;

  // Top and bottom boards always bounce.
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * BALL.wallBounce;
  } else if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * BALL.wallBounce;
  }

  // Goal lines. A ball crossing inside the mouth, under the bar and moving
  // into the goal scores. A ball over the bar drifts into the net and
  // bounces off its back, then comes back out freely. A ball near a post
  // deflects off it. Anything outside the mouth bounces off the boards.
  const nearPost =
    ball.y <= mouthTop + 6 || ball.y >= mouthBottom - 6;
  if (ball.x < left) {
    if (!inMouth) {
      ball.x = left;
      ball.vx = Math.abs(ball.vx) * BALL.wallBounce;
    } else if (ball.vx < 0 && ball.z < 70) {
      if (nearPost) {
        ball.x = left;
        ball.vx = Math.abs(ball.vx) * 0.5;
        return 'post';
      }
      return 'away';
    } else if (ball.vx < 0 && ball.x < left - PITCH.goalDepth) {
      ball.x = left - PITCH.goalDepth;
      ball.vx = Math.abs(ball.vx) * 0.5;
    }
  } else if (ball.x > right) {
    if (!inMouth) {
      ball.x = right;
      ball.vx = -Math.abs(ball.vx) * BALL.wallBounce;
    } else if (ball.vx > 0 && ball.z < 70) {
      if (nearPost) {
        ball.x = right;
        ball.vx = -Math.abs(ball.vx) * 0.5;
        return 'post';
      }
      return 'home';
    } else if (ball.vx > 0 && ball.x > right + PITCH.goalDepth) {
      ball.x = right + PITCH.goalDepth;
      ball.vx = -Math.abs(ball.vx) * 0.5;
    }
  }
  return null;
}

// A loose ball a player runs into is trapped when it is slow enough.
export function tryTrap(ball, player) {
  if (ball.owner) return false;
  const dist = Math.hypot(ball.x - player.x, ball.y - player.y);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (dist < BALL.trapRadius + 4 && speed < BALL.trapMaxSpeed && ball.z < 20) {
    ball.owner = player;
    ball.lastTouch = player;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
    return true;
  }
  return false;
}

// The carrier dribbles the ball a step ahead of their boots.
export function carryBall(ball, player) {
  const ahead = 16;
  ball.x = player.x + player.facing * ahead;
  ball.y = player.y + 2;
  ball.z = 0;
}

// Kick the ball from a player toward a point, with speed and optional rise.
export function kickBall(ball, from, targetX, targetY, speed, rise = 0) {
  const dx = targetX - from.x;
  const dy = targetY - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.lastTouch = from;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = rise;
  ball.z = Math.max(ball.z, 2);
}

// A goalkeeper parry: a fast ball on target is batted away when the keeper
// is on its line. This is what makes shots savable — without it a rising
// shot sails past a diving keeper every time.
export function trySave(ball, keeper, random) {
  if (ball.owner || keeper.saveCooldown > 0) return false;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 300 || ball.z > 75) return false;
  const towardGoal =
    (keeper.team.attackDir === 1 && ball.vx < 0) ||
    (keeper.team.attackDir === -1 && ball.vx > 0);
  if (!towardGoal) return false;
  const dist = Math.hypot(ball.x - keeper.x, ball.y - keeper.y);
  if (dist > 32) return false;
  keeper.saveCooldown = 0.6;
  ball.vx = -ball.vx * 0.42 + (random() - 0.5) * 140;
  ball.vy = ball.vy * 0.2 + (random() - 0.5) * 520;
  ball.vz = 150;
  ball.lastTouch = keeper;
  return true;
}

// A slide tackle: a short lunge that knocks a loose or carried ball free.
export function tryTackle(ball, tackler, players) {
  if (tackler.tackleCooldown > 0 || tackler.tackleTimer > 0) return false;
  tackler.tackleCooldown = PLAYER.tackleCooldownSec;
  tackler.tackleTimer = 0.28;
  const dirX = tackler.facing;
  tackler.vx += dirX * PLAYER.tackleLunge;
  const carrier = ball.owner;
  if (carrier && carrier.team !== tackler.team) {
    const dist = Math.hypot(ball.x - tackler.x, ball.y - tackler.y);
    if (dist < PLAYER.tackleRange + 14) {
      const away = Math.atan2(ball.y - tackler.y, ball.x - tackler.x);
      ball.owner = null;
      ball.vx = Math.cos(away) * 260;
      ball.vy = Math.sin(away) * 260;
      return true;
    }
  }
  void players;
  return false;
}
