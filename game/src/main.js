// main.js — game state, match flow, and the main loop.
// One job: own the match (menu → play → goal → full-time) and drive
// physics, AI, input and rendering each frame.
'use strict';

// ---- State ---------------------------------------------------------------

function newMatchState() {
  const players = [];
  const homeSpots = formationSpots(1);
  const awaySpots = formationSpots(-1);
  for (let i = 0; i < CONFIG.playersPerTeam; i++) {
    players.push(makePlayer('home', i, i === 0, homeSpots[i].x, homeSpots[i].y));
    players.push(makePlayer('away', i, i === 0, awaySpots[i].x, awaySpots[i].y));
  }
  const controlled = players.find((p) => p.team === 'home' && p.index === 3);
  return {
    phase: 'menu',           // menu | play | paused | fulltime
    players,
    controlled,
    ball: makeBall(),
    score: { home: 0, away: 0 },
    timeLeft: CONFIG.matchSeconds,
    goalFlash: 0,            // frames left showing the GOAL! banner
    lastScorer: null,
    confetti: null,
    chaser: { home: null, away: null },
    shotMode: 0,             // 0 = normal, 1..4 = staged screenshot scene
    frame: 0,
    onShoot(p) { AudioFX.kick(); },
  };
}

let state = newMatchState();
let canvas = null;
let ctx = null;

// ---- Match flow ----------------------------------------------------------

function startMatch() {
  const keepShot = state.shotMode;
  state = newMatchState();
  state.shotMode = keepShot;
  state.phase = 'play';
  AudioFX.whistle();
}

function resetPositions(concededTeam) {
  const homeSpots = formationSpots(1);
  const awaySpots = formationSpots(-1);
  for (const p of state.players) {
    const spots = p.team === 'home' ? homeSpots : awaySpots;
    p.x = spots[p.index].x;
    p.y = spots[p.index].y;
    p.vx = 0;
    p.vy = 0;
    p.kickCooldown = 0;
  }
  state.ball = makeBall();
  // The team that conceded kicks off.
  if (concededTeam === 'home') state.ball.x -= 40;
  else state.ball.x += 40;
}

function onGoal(scoringTeam) {
  state.score[scoringTeam]++;
  state.lastScorer = scoringTeam;
  state.goalFlash = 110;
  state.confetti = makeConfetti();
  AudioFX.goalCheer();
  // The conceding team gets the kickoff after the celebration.
  setTimeout(() => {
    if (state.phase !== 'play') return;
    state.confetti = null;
    state.goalFlash = 0;
    resetPositions(scoringTeam === 'home' ? 'away' : 'home');
  }, 1700);
}

function endMatch() {
  state.phase = 'fulltime';
  state.confetti = makeConfetti();
  AudioFX.whistle();
}

function makeConfetti() {
  const pieces = [];
  for (let i = 0; i < 90; i++) {
    pieces.push({
      x: (i * 97.3) % CONFIG.canvasWidth,
      y: (i * 53.7) % 260,
      color: i % 5,
      vy: 1 + (i % 3) * 0.6,
    });
  }
  return pieces;
}

// ---- Player control ------------------------------------------------------

function updateControlledPlayer() {
  const p = state.controlled;
  if (p.kickCooldown > 0) p.kickCooldown--;
  const mv = Input.moveVector();
  const sprint = Input.sprinting() ? CONFIG.sprintMultiplier : 1;
  const speed = p.speed * sprint;
  p.x += mv.x * speed;
  p.y += mv.y * speed;
  if (mv.x !== 0 || mv.y !== 0) {
    p.facing = Math.atan2(mv.y, mv.x);
    p.vx = mv.x * speed;
    p.vy = mv.y * speed;
  }
  clampPlayerToPitch(p);
  dribbleBall(state.ball, p);
  tryTackle(p, state.ball);
}

// Space: shoot toward the enemy goal (or toward the mouse when held).
function shootControlled() {
  const p = state.controlled;
  const ball = state.ball;
  if (state.phase !== 'play' || p.kickCooldown > 0) return;
  const d = distance(p.x, p.y, ball.x, ball.y);
  if (d > CONFIG.kickRange + CONFIG.ballRadius + 10) return;
  const b = pitchBounds();
  const goalX = attackGoalX('home');
  const gy = (b.top + b.bottom) / 2 + (ball.y > (b.top + b.bottom) / 2 ? -16 : 16);
  kickBall(ball, p.x, p.y, CONFIG.shootPower, goalX - ball.x, gy - ball.y);
  ball.lastTouch = 'home';
  p.kickCooldown = 28;
  AudioFX.kick();
}

// Click: pass / shoot toward the cursor.
function clickShoot(mx, my) {
  if (state.phase === 'menu') { startMatch(); return; }
  if (state.phase === 'fulltime') { startMatch(); return; }
  if (state.phase !== 'play') return;
  const p = state.controlled;
  const ball = state.ball;
  if (p.kickCooldown > 0) return;
  const d = distance(p.x, p.y, ball.x, ball.y);
  if (d > CONFIG.kickRange + CONFIG.ballRadius + 10) return;
  const distToCursor = distance(ball.x, ball.y, mx, my);
  const power = distToCursor > 260 ? CONFIG.shootPower : CONFIG.passPower;
  kickBall(ball, p.x, p.y, power, mx - ball.x, my - ball.y);
  ball.lastTouch = 'home';
  p.kickCooldown = 24;
  AudioFX.kick();
}

// ---- Frame update --------------------------------------------------------

function update() {
  state.frame++;
  if (state.phase !== 'play') return;
  if (state.goalFlash > 0) {
    state.goalFlash--;
    if (state.confetti) {
      for (const c of state.confetti) {
        c.y += c.vy;
        if (c.y > CONFIG.canvasHeight) c.y = -10;
      }
    }
    return; // freeze play during the goal celebration
  }

  state.timeLeft -= 1 / 60;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endMatch();
    return;
  }

  updateControlledPlayer();
  updateAI(state);
  const scorer = stepBall(state.ball);
  if (scorer) {
    onGoal(scorer);
    if (state.score[scorer] >= CONFIG.winScore) {
      // Let the banner show, then end the match.
      setTimeout(() => { if (state.phase === 'play') endMatch(); }, 1700);
    }
  }
}

function loop() {
  update();
  renderFrame(ctx, state);
  requestAnimationFrame(loop);
}

// ---- Screenshot scenes ---------------------------------------------------
// ?shot=1..4 renders a fixed, deterministic moment for the screenshots:
// 1 kickoff, 2 attack on goal, 3 goal celebration, 4 full-time.
// No randomness: the same URL always draws the same frame.

function applyShotMode(shot) {
  state.shotMode = shot;
  if (shot === 1) {
    state.phase = 'play';
    state.timeLeft = 118;
  } else if (shot === 2) {
    state.phase = 'play';
    state.timeLeft = 96;
    // Orange striker dribbling into the box, blue keeper set.
    const striker = state.controlled;
    striker.x = 700; striker.y = 300;
    state.ball.x = 726; state.ball.y = 300;
    state.ball.vx = 2; state.ball.vy = 0;
    const keeper = state.players.find((p) => p.team === 'away' && p.isKeeper);
    keeper.x = 884; keeper.y = 300;
    const defender = state.players.find((p) => p.team === 'away' && p.index === 1);
    defender.x = 780; defender.y = 250;
  } else if (shot === 3) {
    state.phase = 'play';
    state.timeLeft = 74;
    state.score.home = 1;
    state.lastScorer = 'home';
    state.goalFlash = 999999;
    state.confetti = makeConfetti();
    state.ball.x = 906; state.ball.y = 300;
    const striker = state.controlled;
    striker.x = 780; striker.y = 300;
  } else if (shot === 4) {
    state.phase = 'fulltime';
    state.score.home = 3;
    state.score.away = 2;
    state.timeLeft = 0;
    state.confetti = makeConfetti();
    state.ball.x = CONFIG.canvasWidth / 2;
    state.ball.y = CONFIG.canvasHeight / 2;
  }
}

// ---- Boot ----------------------------------------------------------------

function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = parseInt(params.get('shot') || '0', 10);
  Input.attach(canvas, {
    onEnter() {
      if (state.phase === 'menu' || state.phase === 'fulltime') startMatch();
    },
    onPause() {
      if (state.phase === 'play') { state.phase = 'paused'; AudioFX.click(); }
      else if (state.phase === 'paused') { state.phase = 'play'; AudioFX.click(); }
    },
    onRestart() { startMatch(); },
    onShootKey() { shootControlled(); },
    onClick(mx, my) { clickShoot(mx, my); },
  });
  if (shot >= 1 && shot <= 4) applyShotMode(shot);
  requestAnimationFrame(loop);
}

window.addEventListener('DOMContentLoaded', boot);
