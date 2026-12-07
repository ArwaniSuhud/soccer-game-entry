// config.js — all tuning constants for Sunset Strikers soccer.
// One job: hold every number the rest of the game reads, so balancing
// never means hunting through logic files.
'use strict';

const CONFIG = {
  // Canvas and pitch
  canvasWidth: 960,
  canvasHeight: 600,
  pitchMargin: 48,          // space around the pitch for the crowd strip
  pitchLineWidth: 3,

  // Match rules
  matchSeconds: 120,        // 2-minute match
  winScore: 3,              // first to 3 ends the match early
  playersPerTeam: 4,        // 1 goalkeeper + 3 outfield players

  // Ball physics
  ballRadius: 9,
  ballFriction: 0.985,      // velocity kept per frame
  ballBounce: 0.62,         // wall bounce energy kept
  ballMaxSpeed: 13,
  kickPower: 9.5,           // kick when standing next to the ball
  shootPower: 14,           // Space / click shoot
  passPower: 8,
  dribbleSpeed: 2.6,        // push speed while the ball is at your feet

  // Players
  playerRadius: 15,
  keeperRadius: 16,
  playerSpeed: 3.1,         // controlled player
  teammateSpeed: 2.7,
  opponentSpeed: 2.6,
  keeperSpeed: 3.4,
  sprintMultiplier: 1.45,
  kickRange: 30,            // how close you must be to kick
  tackleRange: 26,

  // Teams
  homeName: 'Sunset Strikers',
  awayName: 'Harbor Blues',
  homeColor: '#ff7a1a',
  homeDark: '#c2570a',
  awayColor: '#2f7de1',
  awayDark: '#1d56a3',
  homeShort: 'SUN',
  awayShort: 'HAR',
};

// Goal mouths: the pitch ends are open in the middle for goals.
function goalMouth() {
  const top = CONFIG.canvasHeight / 2 - 70;
  const bottom = CONFIG.canvasHeight / 2 + 70;
  return { top, bottom, height: bottom - top };
}

function pitchBounds() {
  return {
    left: CONFIG.pitchMargin,
    right: CONFIG.canvasWidth - CONFIG.pitchMargin,
    top: CONFIG.pitchMargin,
    bottom: CONFIG.canvasHeight - CONFIG.pitchMargin,
  };
}

// Formation spots (fractions of the pitch) for kickoff, per team.
// side: +1 attacks right, -1 attacks left.
function formationSpots(side) {
  const b = pitchBounds();
  const cx = (b.left + b.right) / 2;
  const cy = (b.top + b.bottom) / 2;
  const w = b.right - b.left;
  const h = b.bottom - b.top;
  const f = (fx, fy) => ({
    x: cx + side * fx * w,
    y: cy + fy * h,
  });
  return [
    f(-0.46, 0),      // goalkeeper
    f(-0.28, -0.28),  // defender
    f(-0.28, 0.28),   // defender
    f(-0.06, 0),      // striker (kickoff taker)
  ];
}
