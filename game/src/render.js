// render.js — everything drawn on the canvas.
// One job: turn the game state into pixels. No logic, no input.
'use strict';

function drawPitch(ctx) {
  const b = pitchBounds();
  const g = goalMouth();
  const w = CONFIG.canvasWidth;
  const h = CONFIG.canvasHeight;

  // Crowd strip: dark green surround with speckled fans.
  ctx.fillStyle = '#0d3b1e';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 220; i++) {
    const sx = (i * 137.5) % w;
    const sy = (i * 89.3) % h;
    if (sx > b.left - 6 && sx < b.right + 6 && sy > b.top - 6 && sy < b.bottom + 6) continue;
    ctx.fillRect(sx, sy, 3, 3);
  }

  // Grass with mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3d';
    ctx.fillRect(b.left + (i * (b.right - b.left)) / stripes, b.top,
      (b.right - b.left) / stripes + 1, b.bottom - b.top);
  }

  // Pitch lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = CONFIG.pitchLineWidth;
  ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
  ctx.beginPath();
  ctx.moveTo((b.left + b.right) / 2, b.top);
  ctx.lineTo((b.left + b.right) / 2, b.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc((b.left + b.right) / 2, (b.top + b.bottom) / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc((b.left + b.right) / 2, (b.top + b.bottom) / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes.
  ctx.strokeRect(b.left, (b.top + b.bottom) / 2 - 110, 110, 220);
  ctx.strokeRect(b.right - 110, (b.top + b.bottom) / 2 - 110, 110, 220);
  // Corner arcs.
  const corners = [
    [b.left, b.top, 0], [b.right, b.top, Math.PI / 2],
    [b.right, b.bottom, Math.PI], [b.left, b.bottom, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }

  // Goals: white frames + nets, sticking out of each end.
  drawGoal(ctx, b.left, g, -1);
  drawGoal(ctx, b.right, g, 1);
}

function drawGoal(ctx, x, g, dir) {
  const depth = 18;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(dir < 0 ? x - depth : x, g.top, depth, g.height);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, g.top);
  ctx.lineTo(x + dir * depth, g.top);
  ctx.lineTo(x + dir * depth, g.bottom);
  ctx.lineTo(x, g.bottom);
  ctx.stroke();
  // Net mesh.
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let y = g.top + 8; y < g.bottom; y += 12) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * depth, y);
    ctx.stroke();
  }
  for (let i = 1; i < 3; i++) {
    const nx = x + dir * (depth * i) / 3;
    ctx.beginPath();
    ctx.moveTo(nx, g.top);
    ctx.lineTo(nx, g.bottom);
    ctx.stroke();
  }
}

function drawPlayer(ctx, player, isControlled) {
  const color = player.team === 'home' ? CONFIG.homeColor : CONFIG.awayColor;
  const dark = player.team === 'home' ? CONFIG.homeDark : CONFIG.awayDark;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + player.radius * 0.85, player.radius * 0.9, player.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Facing tick.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + Math.cos(player.facing) * (player.radius + 4),
    player.y + Math.sin(player.facing) * (player.radius + 4));
  ctx.stroke();

  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.index + 1), player.x, player.y + 0.5);

  // Controlled-player ring + arrow.
  if (isControlled) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - player.radius - 18);
    ctx.lineTo(player.x - 7, player.y - player.radius - 8);
    ctx.lineTo(player.x + 7, player.y - player.radius - 8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 5, CONFIG.ballRadius, CONFIG.ballRadius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, CONFIG.ballRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Rotating pentagon mark so spin is visible.
  ctx.fillStyle = '#222222';
  const px = ball.x + Math.cos(ball.spin) * 4;
  const py = ball.y + Math.sin(ball.spin) * 4;
  ctx.beginPath();
  ctx.arc(px, py, 3, 0, Math.PI * 2);
  ctx.fill();
}

// Top scoreboard bar: team names, score, big clock.
function drawScoreboard(ctx, state) {
  const w = CONFIG.canvasWidth;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, w, 40);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 17px sans-serif';

  ctx.fillStyle = CONFIG.homeColor;
  ctx.textAlign = 'right';
  ctx.fillText(CONFIG.homeName, w / 2 - 66, 21);
  ctx.fillStyle = CONFIG.awayColor;
  ctx.textAlign = 'left';
  ctx.fillText(CONFIG.awayName, w / 2 + 66, 21);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(state.score.home + '  -  ' + state.score.away, w / 2, 21);

  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(formatClock(state.timeLeft), 16, 21);
  ctx.textAlign = 'right';
  const phase = state.phase === 'play' ? '2nd HALF' : state.phase.toUpperCase();
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(state.phase === 'play' ? 'LIVE  •  ' + formatClock(state.timeLeft) : phase, w - 16, 21);
  // The clock is drawn twice on purpose: left shows the time, right the phase.
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(formatClock(state.timeLeft), 16, 21);
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

// Bottom help bar.
function drawHelpBar(ctx) {
  const w = CONFIG.canvasWidth;
  const h = CONFIG.canvasHeight;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, h - 26, w, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / Arrows — move    •    SPACE — shoot    •    Click — pass / shoot toward cursor    •    P — pause    •    R — restart', w / 2, h - 13);
}

// Big centred overlay text with a dark band.
function drawOverlay(ctx, title, subtitle, hint) {
  const w = CONFIG.canvasWidth;
  const h = CONFIG.canvasHeight;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(title, w / 2, h / 2 - 50);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(subtitle, w / 2, h / 2 + 4);
  }
  if (hint) {
    ctx.fillStyle = '#cfe8d8';
    ctx.font = '16px sans-serif';
    ctx.fillText(hint, w / 2, h / 2 + 44);
  }
}

// Flashing GOAL! banner, drawn over the pitch for a short time.
function drawGoalBanner(ctx, scorerName, score) {
  const w = CONFIG.canvasWidth;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 190, w, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GOAL!', w / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(scorerName + '  •  ' + score.home + ' - ' + score.away, w / 2, 292);
}

// Confetti dots for celebrations.
function drawConfetti(ctx, pieces) {
  const colors = ['#ffe14d', '#ff7a1a', '#2f7de1', '#ffffff', '#ff4d6d'];
  for (const p of pieces) {
    ctx.fillStyle = colors[p.color % colors.length];
    ctx.fillRect(p.x, p.y, 6, 9);
  }
}

// Full frame: pitch, players, ball, HUD, and any overlay for the phase.
function renderFrame(ctx, state) {
  drawPitch(ctx);
  for (const p of state.players) drawPlayer(ctx, p, p === state.controlled);
  drawBall(ctx, state.ball);
  if (state.confetti) drawConfetti(ctx, state.confetti);
  drawScoreboard(ctx, state);
  drawHelpBar(ctx);

  if (state.goalFlash > 0) {
    const scorer = state.lastScorer === 'home' ? CONFIG.homeName : CONFIG.awayName;
    drawGoalBanner(ctx, scorer, state.score);
  } else if (state.phase === 'menu') {
    drawOverlay(ctx, 'SUNSET STRIKERS', CONFIG.homeName + '  vs  ' + CONFIG.awayName,
      'Press ENTER or click to kick off  •  First to 3 goals or best after 2:00 wins');
  } else if (state.phase === 'paused') {
    drawOverlay(ctx, 'PAUSED', 'Take a breather', 'P — resume    •    R — restart match');
  } else if (state.phase === 'fulltime') {
    const winner = state.score.home > state.score.away ? CONFIG.homeName
      : state.score.away > state.score.home ? CONFIG.awayName : null;
    const title = winner ? winner.toUpperCase() + ' WIN!' : 'DRAW!';
    drawOverlay(ctx, 'FULL TIME', title + '   ' + state.score.home + ' - ' + state.score.away,
      'Press R or click to play again');
  }
}
