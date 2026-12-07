// All drawing: the pitch, the crowd, the players, the ball, the scoreboard
// and the celebration effects. Nothing here changes game state.

import { PITCH, TEAMS, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx, time) {
  // Evening sky and floodlit stands frame the grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1a1033');
  sky.addColorStop(0.45, '#2b1a4d');
  sky.addColorStop(1, '#12081f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stands: four terraces of crowd dots around the pitch.
  drawCrowd(ctx, time, 0);

  // The grass: mowed stripes that catch the floodlights.
  ctx.save();
  ctx.beginPath();
  ctx.rect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.clip();
  for (let i = 0; i < 13; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3c';
    ctx.fillRect(PITCH.x + (i * PITCH.width) / 13, PITCH.y, PITCH.width / 13 + 1, PITCH.height);
  }
  // Floodlight glow from the top corners.
  const glow = ctx.createRadialGradient(PITCH.x + 120, PITCH.y + 40, 20, PITCH.x + 120, PITCH.y + 40, 620);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.restore();

  // Line markings.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = PITCH.lineWidth;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      side === 0 ? x0 : x0 - 168,
      PITCH.y + 96,
      168,
      PITCH.height - 192,
    );
    ctx.strokeRect(
      side === 0 ? x0 : x0 - 72,
      PITCH.y + 184,
      72,
      PITCH.height - 368,
    );
    ctx.beginPath();
    ctx.arc(x0 + dir * 118, PITCH.y + PITCH.height / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(x0 + dir * 118, PITCH.y + PITCH.height / 2, 62, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [PITCH.y, PITCH.y + PITCH.height]) {
      ctx.beginPath();
      ctx.arc(x0, cy, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
    }
  }
  drawGoals(ctx);
}

function drawGoals(ctx) {
  const mouthTop = PITCH.y + (PITCH.height - PITCH.goalMouth) / 2;
  const mouthBottom = mouthTop + PITCH.goalMouth;
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fillRect(x0, mouthTop, PITCH.goalDepth, PITCH.goalMouth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = mouthTop + (i * PITCH.goalMouth) / 4;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + PITCH.goalDepth, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 2; i++) {
      const x = x0 + (i * PITCH.goalDepth) / 2;
      ctx.beginPath();
      ctx.moveTo(x, mouthTop);
      ctx.lineTo(x, mouthBottom);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(side === 0 ? PITCH.x : PITCH.x + PITCH.width, mouthTop);
    ctx.lineTo(side === 0 ? PITCH.x : PITCH.x + PITCH.width, mouthBottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width, mouthTop);
    ctx.lineTo(side === 0 ? PITCH.x : PITCH.x + PITCH.width, mouthTop);
    ctx.moveTo(side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width, mouthBottom);
    ctx.lineTo(side === 0 ? PITCH.x : PITCH.x + PITCH.width, mouthBottom);
    ctx.stroke();
  }
}

// The crowd: rows of coloured dots that sway, and leap when a goal goes in.
export function drawCrowd(ctx, time, excitement) {
  const palette = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e2e8f0', '#fb923c'];
  const rows = [
    { y: 18, x0: 60, x1: 1220, step: 17 },
    { y: 44, x0: 60, x1: 1220, step: 19 },
    { y: 70, x0: 60, x1: 1220, step: 17 },
    { y: 700, x0: 60, x1: 1220, step: 17 },
  ];
  ctx.save();
  for (const row of rows) {
    for (let x = row.x0, i = 0; x < row.x1; x += row.step, i++) {
      const wave = Math.sin(time * 2.1 + i * 0.7 + x * 0.02) * 1.2;
      const jump = excitement > 0 ? Math.abs(Math.sin(time * 9 + i)) * 10 * excitement : 0;
      ctx.fillStyle = palette[(i * 7 + Math.floor(x / 50)) % palette.length];
      ctx.beginPath();
      ctx.arc(x, row.y + wave - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Side stands.
  for (const sx of [26, 54, 1254]) {
    for (let y = 110, i = 0; y < 660; y += 19, i++) {
      const wave = Math.sin(time * 1.7 + i * 0.9) * 1.2;
      const jump = excitement > 0 ? Math.abs(Math.sin(time * 9 + i * 1.3)) * 9 * excitement : 0;
      ctx.fillStyle = palette[(i * 5 + Math.floor(y / 40)) % palette.length];
      ctx.beginPath();
      ctx.arc(sx, y + wave - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPlayer(ctx, player, controlled, time) {
  const team = player.team;
  const tackling = player.tackleTimer > 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(-6, -20);
    ctx.lineTo(6, -20);
    ctx.closePath();
    ctx.fill();
  }
  // Legs (a simple two-step run cycle).
  const runPhase = Math.hypot(player.vx, player.vy) > 30 ? time * 14 : time * 2;
  const legSwing = Math.sin(runPhase) * 5;
  ctx.strokeStyle = team.shorts;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(-4 + legSwing, 13);
  ctx.moveTo(0, 6);
  ctx.lineTo(4 - legSwing, 13);
  ctx.stroke();
  // Body: the kit, leaning into a tackle.
  ctx.rotate(tackling ? 0.5 * player.facing : 0);
  ctx.fillStyle = player.role === 'GK' ? '#facc15' : team.shirt;
  ctx.beginPath();
  ctx.arc(0, -2, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.shirtDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, -2);
  // Head.
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(0, -17, 7.5, 0, Math.PI * 2);
  ctx.fill();
  // Hair cap in the team colour.
  ctx.fillStyle = team.shirtDark;
  ctx.beginPath();
  ctx.arc(0, -19, 7.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Stamina bar under the controlled player.
  if (controlled) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(ctx, player.x - 22, player.y + 20, 44, 6, 3);
    ctx.fill();
    ctx.fillStyle = player.stamina > 30 ? '#4ade80' : '#f87171';
    roundRect(ctx, player.x - 21, player.y + 21, 42 * (player.stamina / 100), 4, 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawBall(ctx, ball) {
  // Shadow stays on the grass; the ball rises above it on a shot.
  const scale = 1 + ball.z / 160;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 8, 9 * (1 - ball.z / 400), 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(ball.x, ball.y - ball.z * 0.55);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Classic pentagon patches, rotated by the ball's spin.
  ctx.fillStyle = '#1e293b';
  ctx.save();
  ctx.rotate(ball.spin);
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

// Confetti and the goal flash live in the game state; this draws them.
export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  }
  ctx.restore();
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, score, clockSec, state) {
  const cx = VIEW.width / 2;
  ctx.save();
  // Score bug.
  ctx.fillStyle = 'rgba(10, 10, 20, 0.82)';
  roundRect(ctx, cx - 190, 10, 380, 46, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('SUNDOWN', cx - 128, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${score.home}  -  ${score.away}`, cx, 33);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('HARBOR', cx + 128, 34);
  // The clock sits under the score.
  ctx.fillStyle = 'rgba(10, 10, 20, 0.82)';
  roundRect(ctx, cx - 52, 60, 104, 28, 8);
  ctx.fill();
  ctx.fillStyle = clockSec <= 30 && state === 'play' ? '#f87171' : '#fde68a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(formatClock(clockSec), cx, 75);
  ctx.restore();
}

export function drawHints(ctx, state) {
  ctx.save();
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (state === 'play') {
    const text = 'WASD / Arrows — move    SHIFT — sprint    SPACE — pass    CLICK / K — shoot    X — slide tackle    P — pause';
    const w = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(8, 6, 18, 0.72)';
    roundRect(ctx, VIEW.width / 2 - w / 2 - 12, VIEW.height - 24, w + 24, 20, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText(text, VIEW.width / 2, VIEW.height - 14);
  }
  ctx.restore();
}

export function drawBanner(ctx, text, subtext, time) {
  const pulse = 1 + Math.sin(time * 6) * 0.03;
  ctx.save();
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#fde047';
  ctx.fillText(text, 0, 0);
  if (subtext) {
    ctx.font = 'bold 22px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(subtext, 0, 58);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtext, 0, 58);
  }
  ctx.restore();
}

export function drawTitle(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 6, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('— A THREE-MINUTE DERBY UNDER THE LIGHTS —', VIEW.width / 2, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 88px sans-serif';
  ctx.fillText('SUNDOWN', VIEW.width / 2, 250);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('STRIKERS', VIEW.width / 2, 340);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px sans-serif';
  ctx.fillText('Sundown Strikers  vs  Harbor City  •  5-a-side  •  first to the final whistle', VIEW.width / 2, 408);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 22px sans-serif';
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER TO KICK OFF', VIEW.width / 2, 478);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / Arrows move  •  SHIFT sprint (stamina)  •  SPACE pass  •  CLICK or K shoot at the mouse', VIEW.width / 2, 536);
  ctx.fillText('X slide tackle  •  P pause  •  R restart  •  the clock ends the match at 03:00', VIEW.width / 2, 564);
  ctx.restore();
}

export function drawFullTime(ctx, score, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 6, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 76px sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(`SUNDOWN ${score.home}  —  ${score.away} HARBOR`, VIEW.width / 2, 340);
  const verdict =
    score.home > score.away ? 'Sundown Strikers take the derby!' :
    score.away > score.home ? 'Harbor City steal it at the death!' :
    'Honours even under the lights.';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(verdict, VIEW.width / 2, 412);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '19px sans-serif';
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) ctx.fillText('Press R to play again', VIEW.width / 2, 486);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 6, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '19px sans-serif';
  ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 44);
  ctx.restore();
}
