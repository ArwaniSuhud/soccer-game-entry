// input.js — keyboard and mouse state.
// One job: remember which keys and buttons are held, and where the mouse is.
'use strict';

const Input = {
  keys: {},
  mouseX: CONFIG.canvasWidth / 2,
  mouseY: CONFIG.canvasHeight / 2,
  mouseClicked: false,
  mouseDown: false,

  attach(canvas, callbacks) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        if (e.key === 'Enter') callbacks.onEnter();
        if (e.key === 'p' || e.key === 'P') callbacks.onPause();
        if (e.key === 'r' || e.key === 'R') callbacks.onRestart();
        if (e.key === ' ') callbacks.onShootKey();
      }
      this.keys[e.key.toLowerCase()] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * CONFIG.canvasWidth;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * CONFIG.canvasHeight;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouseDown = true;
      this.mouseClicked = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * CONFIG.canvasWidth;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * CONFIG.canvasHeight;
      callbacks.onClick(this.mouseX, this.mouseY);
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  // Movement vector from WASD / arrow keys, normalized.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys['a'] || this.keys['arrowleft']) x -= 1;
    if (this.keys['d'] || this.keys['arrowright']) x += 1;
    if (this.keys['w'] || this.keys['arrowup']) y -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.sqrt(x * x + y * y);
    return { x: x / len, y: y / len };
  },

  sprinting() {
    return !!(this.keys['shift']);
  },
};
