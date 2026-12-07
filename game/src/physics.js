// physics.js — ball and player movement, collisions, goals.
// One job: move things and decide what touched what. No drawing, no AI.
'use strict';

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

function normalize(dx, dy) {
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: dx / len, y: dy / len };
}

// A fresh ball at centre spot, still.
function makeBall() {
  return {
    x: CONFIG.canvasWidth / 2,
    y: CONFIG.canvasHeight / 2,
    vx: 0,
    vy: 0,
    lastTouch: null, // 'home' | 'away' | null
    spin: 0,
  };
}

// A fresh player: x/y are set by the caller (formation).
function makePlayer(team, index, isKeeper, x, y) {
  return {
    team, index, isKeeper,
    x, y,
    vx: 0, vy: 0,
    radius: isKeeper ? CONFIG.keeperRadius : CONFIG.playerRadius,
    speed: isKeeper ? CONFIG.keeperSpeed : CONFIG.playerSpeed,
    facing: team === 'home' ? 0 : Math.PI, // radians, home faces right
    kickCooldown: 0,
    stunned: 0,
  };
}

// Move the ball one frame: friction, wall bounces, goal detection.
// Returns 'home' | 'away' | null — the team that just scored.
function stepBall(ball) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= CONFIG.ballFriction;
  ball.vy *= CONFIG.ballFriction;
  if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.05) ball.vy = 0;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > CONFIG.ballMaxSpeed) {
    ball.vx = (ball.vx / speed) * CONFIG.ballMaxSpeed;
    ball.vy = (ball.vy / speed) * CONFIG.ballMaxSpeed;
  }
  ball.spin += speed * 0.02;

  const b = pitchBounds();
  const g = goalMouth();
  const r = CONFIG.ballRadius;

  // Left / right ends: goal if inside the mouth, wall otherwise.
  if (ball.x - r < b.left) {
    if (ball.y > g.top && ball.y < g.bottom) return 'away'; // ball entered left goal: away scores
    ball.x = b.left + r;
    ball.vx = Math.abs(ball.vx) * CONFIG.ballBounce;
  }
  if (ball.x + r > b.right) {
    if (ball.y > g.top && ball.y < g.bottom) return 'home'; // ball entered right goal: home scores
    ball.x = b.right - r;
    ball.vx = -Math.abs(ball.vx) * CONFIG.ballBounce;
  }
  // Top / bottom walls always bounce.
  if (ball.y - r < b.top) {
    ball.y = b.top + r;
    ball.vy = Math.abs(ball.vy) * CONFIG.ballBounce;
  }
  if (ball.y + r > b.bottom) {
    ball.y = b.bottom - r;
    ball.vy = -Math.abs(ball.vy) * CONFIG.ballBounce;
  }
  return null;
}

// Kick the ball away from (fromX, fromY) with the given power.
function kickBall(ball, fromX, fromY, power, dirX, dirY) {
  let d;
  if (dirX === undefined) {
    d = normalize(ball.x - fromX, ball.y - fromY);
  } else {
    d = normalize(dirX, dirY);
  }
  ball.vx = d.x * power;
  ball.vy = d.y * power;
}

// Soft push: dribbling — nudge the ball ahead of a running player.
function dribbleBall(ball, player) {
  const d = distance(player.x, player.y, ball.x, ball.y);
  if (d < player.radius + CONFIG.ballRadius + 4) {
    const n = normalize(ball.x - player.x, ball.y - player.y);
    const push = CONFIG.dribbleSpeed;
    ball.x += n.x * push * 0.4;
    ball.y += n.y * push * 0.4;
    ball.vx += n.x * 0.35;
    ball.vy += n.y * 0.35;
    ball.lastTouch = player.team;
  }
}

// Keep a player inside the pitch (keepers stay near their own goal).
function clampPlayerToPitch(player) {
  const b = pitchBounds();
  const r = player.radius;
  if (player.isKeeper) {
    const ownLeft = player.team === 'home' ? b.left : b.right - 130;
    const ownRight = player.team === 'home' ? b.left + 130 : b.right;
    player.x = clamp(player.x, ownLeft + r, ownRight - r);
  } else {
    player.x = clamp(player.x, b.left + r, b.right - r);
  }
  player.y = clamp(player.y, b.top + r, b.bottom - r);
}

// Push two overlapping players apart so they cannot stand inside each other.
function separatePlayers(a, b) {
  const d = distance(a.x, a.y, b.x, b.y);
  const min = a.radius + b.radius - 2;
  if (d > 0 && d < min) {
    const n = normalize(b.x - a.x, b.y - a.y);
    const push = (min - d) / 2;
    a.x -= n.x * push;
    a.y -= n.y * push;
    b.x += n.x * push;
    b.y += n.y * push;
  }
}

// Move a player toward a target point, capped at its speed.
function moveToward(player, tx, ty, speedScale) {
  const d = distance(player.x, player.y, tx, ty);
  if (d < 2) return;
  const n = normalize(tx - player.x, ty - player.y);
  const speed = player.speed * (speedScale || 1);
  player.x += n.x * speed;
  player.y += n.y * speed;
  player.facing = Math.atan2(n.y, n.x);
  player.vx = n.x * speed;
  player.vy = n.y * speed;
}

// Try a tackle: if an opponent is close enough to the ball carrier's
// ball, poke it loose. Returns true when a tackle happened.
function tryTackle(tackler, ball) {
  if (tackler.kickCooldown > 0) return false;
  const d = distance(tackler.x, tackler.y, ball.x, ball.y);
  if (d > CONFIG.tackleRange + CONFIG.ballRadius) return false;
  const away = normalize(ball.x - tackler.x, ball.y - tackler.y);
  ball.vx += away.x * 5;
  ball.vy += away.y * 5;
  ball.lastTouch = tackler.team;
  tackler.kickCooldown = 25;
  return true;
}
