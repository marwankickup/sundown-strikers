// Team AI: pressing, marking, supporting runs and goalkeeping.
// Every decision is a small readable rule, so a move is shaped, not chased.

import { AI, BALL, PITCH, PLAYER } from './config.js';
import { kickBall, movePlayer, tryTackle } from './physics.js';

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function directionToward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  return { x: dx / dist, y: dy / dist };
}

// The pass target: the teammate best placed ahead of the passer, weighted
// by how open they are and how far up the pitch they are.
export function choosePassTarget(passer, teammates, opponents) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.role === 'GK') continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > 620) continue;
    const forward = dx * passer.team.attackDir;
    // Openness: how much room the receiver has before the nearest opponent.
    let nearestFoe = Infinity;
    for (const foe of opponents ?? []) {
      nearestFoe = Math.min(nearestFoe, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    }
    const openness = Math.min(nearestFoe / 220, 1);
    const score = forward * 1.4 + openness * 140 - dist * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Lead a pass so the receiver runs onto it instead of waiting for it.
export function passTo(ball, passer, target) {
  const leadX = target.x + target.vx * AI.passLead;
  const leadY = target.y + target.vy * AI.passLead;
  kickBall(ball, passer, leadX, leadY, BALL.passSpeed, 0);
}

// Where a player stands when their team does not have the ball: their
// formation spot, shifted toward the ball so the shape stays compact.
function formationSpot(player, ball) {
  const dir = player.team.attackDir;
  const shift = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.22 * dir;
  const shiftY = (ball.y - (PITCH.y + PITCH.height / 2)) * 0.18;
  return {
    x: player.homeX + shift,
    y: player.homeY + shiftY,
  };
}

// A goalkeeper holds the line between the posts, steps out for a slow ball
// near the box, dives across a shot on target, and — when they end up with
// the ball — plays it out to a teammate instead of standing on it.
export function updateGoalkeeper(keeper, ball, teammates, dt, random) {
  if (ball.owner === keeper) {
    keeper.gkHold = (keeper.gkHold ?? 0) + dt;
    if (keeper.gkHold > 0.9) {
      keeper.gkHold = 0;
      const target = choosePassTarget(keeper, teammates);
      if (target) {
        passTo(ball, keeper, target);
      } else {
        // No safe pass: clear it upfield.
        const goalX = keeper.team.attackDir === 1 ? PITCH.x + PITCH.width : PITCH.x;
        kickBall(ball, keeper, goalX, PITCH.y + PITCH.height / 2, BALL.passSpeed + 120, 40);
      }
      return false;
    }
    return false;
  }
  keeper.gkHold = 0;
  const goalX = keeper.team.attackDir === 1
    ? PITCH.x + PLAYER.radius
    : PITCH.x + PITCH.width - PLAYER.radius;
  const centerY = PITCH.y + PITCH.height / 2;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const shotComing =
    ball.owner === null && ballSpeed > 420 && ball.z < 40 &&
    ((keeper.team.attackDir === 1 && ball.vx < 0) || (keeper.team.attackDir === -1 && ball.vx > 0));
  let targetX = goalX;
  let targetY = centerY + (ball.y - centerY) * 0.42;
  let sprint = false;
  if (shotComing) {
    // Dive across the line toward where the ball will cross it.
    const timeToLine = Math.abs((goalX - ball.x) / (ball.vx || 1));
    const crossY = ball.y + ball.vy * Math.min(timeToLine, 0.8);
    targetY = Math.max(PITCH.y + 30, Math.min(PITCH.y + PITCH.height - 30, crossY + (random() - 0.5) * 26));
    targetX = goalX + keeper.team.attackDir * 6;
    sprint = true;
  } else if (ball.owner === null && ballSpeed < 200 && Math.abs(ball.x - goalX) < 170) {
    targetX = ball.x;
    targetY = ball.y;
  }
  const dir = directionToward(keeper, { x: targetX, y: targetY });
  const dist = distance(keeper, { x: targetX, y: targetY });
  if (dist > 6) movePlayer(keeper, dir.x, dir.y, dt, sprint);
  return shotComing;
}

// One AI outfield player: press the carrier, mark a runner, or support.
export function updateOutfieldAI(player, ball, teammates, opponents, dt, random) {
  const myTeamHasBall = ball.owner && ball.owner.team === player.team;
  const carrier = ball.owner;
  let target = null;
  let sprint = false;

  if (myTeamHasBall) {
    // Support: hold a lane ahead of the carrier, ready for a pass.
    const spot = formationSpot(player, ball);
    const ahead = carrier ? carrier.x + carrier.team.attackDir * 120 : spot.x;
    target = {
      x: spot.x * 0.55 + ahead * 0.45,
      y: spot.y + (random() - 0.5) * 8,
    };
    if (carrier === player) {
      // Pressed hard by a defender? Lay it off to an open teammate.
      const nearestFoe = [...opponents].sort((a, b) => distance(a, player) - distance(b, player))[0];
      if (nearestFoe && distance(nearestFoe, player) < 46) {
        const target = choosePassTarget(player, teammates, opponents);
        if (target) {
          passTo(ball, player, target);
          return 'pass';
        }
      }
      // Otherwise dribble upfield and shoot when the goal opens up.
      const goalX = player.team.attackDir === 1
        ? PITCH.x + PITCH.width
        : PITCH.x;
      const goalY = PITCH.y + PITCH.height / 2 + (random() - 0.5) * 110;
      const distToGoal = Math.abs(goalX - player.x);
      if (distToGoal < 230 && Math.abs(player.y - goalY) < 130) {
        kickBall(ball, player, goalX, goalY, BALL.shootSpeed, BALL.shotRise);
        return 'shoot';
      }
      // A defender right in the way? Sidestep around them instead of
      // running straight into the tackle.
      target = { x: goalX, y: goalY };
      if (nearestFoe && distance(nearestFoe, player) < 70) {
        const dodge = player.y >= nearestFoe.y ? 90 : -90;
        target = {
          x: goalX,
          y: Math.max(PITCH.y + 24, Math.min(PITCH.y + PITCH.height - 24, player.y + dodge)),
        };
      }
      sprint = player.stamina > 30;
    }
  } else if (carrier) {
    // Defend: the closest two of the defending team press, the rest drop
    // into shape.
    const pressers = [...teammates]
      .filter((p) => p.role !== 'GK')
      .sort((a, b) => distance(a, carrier) - distance(b, carrier))
      .slice(0, 2);
    if (pressers.includes(player) && distance(player, carrier) < AI.pressRadius) {
      target = { x: carrier.x, y: carrier.y };
      sprint = distance(player, carrier) > 60 && player.stamina > 25;
      // Close enough to nick the ball: slide in.
      if (distance(player, carrier) < PLAYER.tackleRange + 12) {
        tryTackle(ball, player, opponents);
      }
    } else {
      target = formationSpot(player, ball);
    }
  } else {
    // Loose ball: the nearest player on each side chases it.
    const nearest = [...teammates]
      .filter((p) => p.role !== 'GK')
      .sort((a, b) => distance(a, ball) - distance(b, ball))[0];
    if (nearest === player) {
      target = { x: ball.x, y: ball.y };
      sprint = player.stamina > 30;
    } else {
      target = formationSpot(player, ball);
    }
  }

  if (!target) return null;
  const dir = directionToward(player, target);
  const dist = distance(player, target);
  if (dist > 8) movePlayer(player, dir.x, dir.y, dt, sprint);
  return null;
}
