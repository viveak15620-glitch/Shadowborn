export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouseButtons = new Set();
    this.mouseJustPressed = new Set();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.isPointerLocked = false;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onMouseMove = (e) => {
      if (this.isPointerLocked) {
        this.mouseDeltaX += e.movementX || 0;
        this.mouseDeltaY += e.movementY || 0;
      }
    };

    this._onMouseDown = (e) => {
      if (this.isPointerLocked) {
        if (!this.mouseButtons.has(e.button)) {
          this.mouseJustPressed.add(e.button);
        }
        this.mouseButtons.add(e.button);
      }
    };

    this._onMouseUp = (e) => {
      this.mouseButtons.delete(e.button);
    };

    this._onPointerLockChange = () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
      if (!this.isPointerLocked) {
        this.keys.clear();
        this.mouseButtons.clear();
      }
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  requestPointerLock() {
    if (document.pointerLockElement !== this.domElement) {
      try {
        const res = this.domElement.requestPointerLock?.();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore pointer lock errors in restricted frames
      }
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  isKeyDown(code) {
    return this.keys.has(code);
  }

  wasKeyPressed(code) {
    return this.justPressed.has(code);
  }

  isMouseDown(button) {
    return this.mouseButtons.has(button);
  }

  wasMousePressed(button) {
    return this.mouseJustPressed.has(button);
  }

  consumeMouseDelta() {
    const dx = this.mouseDeltaX;
    const dy = this.mouseDeltaY;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return { dx, dy };
  }

  endFrame() {
    this.justPressed.clear();
    this.mouseJustPressed.clear();
  }
}
