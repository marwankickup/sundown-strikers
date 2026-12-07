// Keyboard and mouse input, gathered in one place.
// The game reads this each frame; nothing else touches DOM events.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this._pressed = new Set();
    this._canvas = canvas;

    window.addEventListener('keydown', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!this.keys.has(key)) this._pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(key);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      this.mouse.down = true;
      this.mouse.clicked = true;
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  // True only on the frame the key went down.
  pressed(key) {
    return this._pressed.has(key);
  }

  held(key) {
    return this.keys.has(key);
  }

  // Movement vector from WASD or the arrow keys, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held('a') || this.held('ArrowLeft')) x -= 1;
    if (this.held('d') || this.held('ArrowRight')) x += 1;
    if (this.held('w') || this.held('ArrowUp')) y -= 1;
    if (this.held('s') || this.held('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  // Call at the end of each frame so pressed/clicked fire exactly once.
  endFrame() {
    this._pressed.clear();
    this.mouse.clicked = false;
  }
}
