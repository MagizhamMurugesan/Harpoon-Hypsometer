export class InputManager {
  constructor(canvas, onUserInteraction = () => {}) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();

    this.pointer = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      isDown: false,
      justClicked: false,
    };

    this._onKeyDown = (e) => {
      onUserInteraction();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        this.justPressed.add(e.code);
      }
      this.keys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.pointer.x = (e.clientX - rect.left) * scaleX;
      this.pointer.y = (e.clientY - rect.top) * scaleY;
    };

    this._onPointerDown = (e) => {
      onUserInteraction();
      this._onPointerMove(e);
      if (!this.pointer.isDown) {
        this.pointer.justClicked = true;
      }
      this.pointer.isDown = true;
    };

    this._onPointerUp = () => {
      this.pointer.isDown = false;
    };

    this._onBlur = () => {
      this.keys.clear();
      this.justPressed.clear();
      this.pointer.isDown = false;
      this.pointer.justClicked = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('mousemove', this._onPointerMove);
    this.canvas.addEventListener('mousedown', this._onPointerDown);
    window.addEventListener('mouseup', this._onPointerUp);
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  wasKeyPressed(code) {
    return this.justPressed.has(code);
  }

  endFrame() {
    this.justPressed.clear();
    this.pointer.justClicked = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('mousemove', this._onPointerMove);
    this.canvas.removeEventListener('mousedown', this._onPointerDown);
    window.removeEventListener('mouseup', this._onPointerUp);
  }
}
