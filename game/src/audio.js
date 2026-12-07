// audio.js — synthesized sound effects with WebAudio.
// One job: make every sound from oscillators, no audio files, no network.
'use strict';

const AudioFX = {
  ctx: null,
  enabled: true,

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch (err) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  // Short beep: frequency sweep from `from` to `to` over `seconds`.
  beep(from, to, seconds, type, volume) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(from, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume || 0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch (err) {
      // Sound is optional: never break the game for it.
    }
  },

  kick() { this.beep(180, 60, 0.12, 'triangle', 0.25); },
  whistle() {
    this.beep(2200, 2200, 0.18, 'square', 0.08);
    setTimeout(() => this.beep(2200, 2200, 0.3, 'square', 0.08), 220);
  },
  goalCheer() {
    // Rising three-note cheer.
    this.beep(523, 523, 0.14, 'sine', 0.2);
    setTimeout(() => this.beep(659, 659, 0.14, 'sine', 0.2), 140);
    setTimeout(() => this.beep(784, 1046, 0.35, 'sine', 0.22), 280);
  },
  click() { this.beep(800, 600, 0.05, 'sine', 0.08); },
};
