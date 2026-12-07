// ai.js — brains for the computer-controlled players.
// One job: decide where each AI player runs each frame. No drawing.
'use strict';

// Which goal a team attacks: home attacks the right goal, away the left.
function attackGoalX(team) {
  const b = pitchBounds();
  return team === 'home' ? b.right : b.left;
}

function ownGoalX(team) {
  const b = pitchBounds();
  return team === 'home' ? b.left : b.right;
}

// Pick the outfield player of a team closest to the ball — the chaser.
function pickChaser(state, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== team || p.isKeeper) continue;
    const d = distance(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Steer one AI outfield player: chase the ball, support, or hold shape.
function steerOutfield(player, state) {
  const ball = state.ball;
  const b = pitchBounds();
  const cy = (b.top + b.bottom) / 2;
  const attackX = attackGoalX(player.team);
  const chaser = state.chaser[player.team];
  const ballOwnedByUs = ball.lastTouch === player.team;

  if (chaser === player) {
    // Chaser: run at the ball, then shoot when close to the enemy goal.
    moveToward(player, ball.x, ball.y, 1);
    const dGoal = Math.abs(ball.x - attackX);
    const dBall = distance(player.x, player.y, ball.x, ball.y);
    if (dBall < CONFIG.kickRange && dGoal < 260 && player.kickCooldown <= 0) {
      const gy = cy + (ball.y > cy ? -18 : 18);
      kickBall(ball, player.x, player.y, CONFIG.shootPower, attackX - ball.x, gy - ball.y);
      player.kickCooldown = 30;
      state.onShoot(player);
    } else if (dBall < CONFIG.kickRange && player.kickCooldown <= 0) {
      // Dribble forward: nudge the ball toward the enemy goal.
      kickBall(ball, player.x, player.y, CONFIG.passPower, attackX - ball.x, (cy - ball.y) * 0.3);
      player.kickCooldown = 22;
    }
    return;
  }

  // Support: hold a spot between the ball and our goal, spread out by index.
  const spread = player.index === 1 ? -0.26 : player.index === 2 ? 0.26 : 0;
  const supportX = ball.x + (attackX - ball.x) * 0.25;
  const supportY = clamp(ball.y + spread * (b.bottom - b.top) * 0.5, b.top + 30, b.bottom - 30);
  if (ballOwnedByUs && Math.abs(ball.x - attackX) < 320) {
    // Push up when our team attacks.
    moveToward(player, supportX + (attackX - ball.x) * 0.2, supportY, 0.9);
  } else {
    moveToward(player, supportX, supportY, 0.85);
  }
}

// Steer a goalkeeper: shuffle along the goal line tracking the ball,
// rush out a little when the ball gets very close.
function steerKeeper(player, state) {
  const ball = state.ball;
  const b = pitchBounds();
  const cy = (b.top + b.bottom) / 2;
  const goalX = ownGoalX(player.team);
  const lineX = player.team === 'home'
    ? b.left + player.radius + 6
    : b.right - player.radius - 6;
  const dBall = distance(player.x, player.y, ball.x, ball.y);

  if (dBall < 130 && Math.abs(ball.x - goalX) < 170) {
    // Rush out to smother the ball.
    moveToward(player, ball.x, ball.y, 1);
  } else {
    // Stay on the line, mirroring the ball's height.
    const targetY = clamp(ball.y, cy - 60, cy + 60);
    moveToward(player, lineX, targetY, 1);
  }
  player.facing = player.team === 'home' ? 0 : Math.PI;

  // Keeper clearance: boot it away when it reaches his feet.
  const d = distance(player.x, player.y, ball.x, ball.y);
  if (d < CONFIG.kickRange + 4 && player.kickCooldown <= 0) {
    const attackX = attackGoalX(player.team);
    kickBall(ball, player.x, player.y, CONFIG.shootPower, attackX - ball.x, (cy - ball.y) * 0.5);
    player.kickCooldown = 35;
    state.onShoot(player);
  }
}

// One AI tick for every non-controlled player.
function updateAI(state) {
  const players = state.players;
  state.chaser = {
    home: pickChaser(state, 'home'),
    away: pickChaser(state, 'away'),
  };
  // The human controls the home striker (index 3); everyone else is AI.
  for (const p of players) {
    if (p === state.controlled) continue;
    if (p.kickCooldown > 0) p.kickCooldown--;
    if (p.stunned > 0) { p.stunned--; continue; }
    if (p.isKeeper) steerKeeper(p, state);
    else steerOutfield(p, state);
    clampPlayerToPitch(p);
    if (!p.isKeeper) tryTackle(p, state.ball);
  }
  // Keep bodies apart.
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      separatePlayers(players[i], players[j]);
    }
  }
}
