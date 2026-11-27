// Gobble Dash — keyboard and mouse input.
// One small class owns every control so the rest of the game just reads
// plain fields. Keyboard: arrows / WASD to run, jump and duck, Space to
// jump, P pause, M mute, R restart. Mouse: hold the pointer to steer the
// turkey toward it, click (or press) to jump and to press screen buttons.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.duck = false;
    this.jumpHeld = false;
    this.jumpEdge = false; // set on the frame a jump is first pressed
    this.pressEdge = false; // any key or click, for title/end screens
    this.pauseEdge = false;
    this.muteEdge = false;
    this.restartEdge = false;
    this.pointerX = -1;
    this.pointerY = -1;
    this.pointerDown = false;
    this.pointerEdge = false;

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e, true));
    window.addEventListener('pointerup', (e) => this.onPointer(e, false));
    canvas.addEventListener('pointermove', (e) => this.trackPointer(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  onKey(e, down) {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (down && !e.repeat) {
      this.pressEdge = true;
      if (code === 'KeyP' || code === 'Escape') this.pauseEdge = true;
      if (code === 'KeyM') this.muteEdge = true;
      if (code === 'KeyR') this.restartEdge = true;
    }
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.left = down;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.right = down;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.duck = down;
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        if (down && !this.jumpHeld && !e.repeat) this.jumpEdge = true;
        this.jumpHeld = down;
        break;
      default:
        break;
    }
  }

  trackPointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    this.pointerY = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
  }

  onPointer(e, down) {
    if (e.target === this.canvas) this.trackPointer(e);
    if (down) {
      this.pressEdge = true;
      this.pointerEdge = true;
      this.jumpEdge = true;
      this.pointerDown = true;
      this.canvas.focus();
    } else {
      this.pointerDown = false;
    }
  }

  // Steering with the mouse: while the pointer is held, the turkey drifts
  // toward the pointer's height — up to glide higher, low to dive.
  pointerSteer() {
    if (!this.pointerDown || this.pointerY < 0) return 0;
    return this.pointerY;
  }

  // Called once at the end of each frame to clear one-frame edge flags.
  endFrame() {
    this.jumpEdge = false;
    this.pressEdge = false;
    this.pauseEdge = false;
    this.muteEdge = false;
    this.restartEdge = false;
    this.pointerEdge = false;
  }
}
