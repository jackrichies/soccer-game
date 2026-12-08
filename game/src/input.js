// Keyboard and mouse input: one clear job — turn raw browser events into
// a single plain object the match logic reads every frame.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0, // -1..1, left/right
    moveY: 0, // -1..1, up/down
    sprint: false,
    shootPressed: false, // true for exactly one frame after Space goes down
    passPressed: false, // true for exactly one frame after X goes down
    tacklePressed: false, // true for exactly one frame after C or Z goes down
    startPressed: false, // true for exactly one frame after Enter goes down
    pausePressed: false, // true for exactly one frame after P goes down
    mutePressed: false, // true for exactly one frame after M goes down
    clickPoint: null, // {x, y} in canvas pixels, set for one frame after a click
    consumeShoot() { const v = this.shootPressed; this.shootPressed = false; return v; },
    consumePass() { const v = this.passPressed; this.passPressed = false; return v; },
    consumeTackle() { const v = this.tacklePressed; this.tacklePressed = false; return v; },
    consumeStart() { const v = this.startPressed; this.startPressed = false; return v; },
    consumePause() { const v = this.pausePressed; this.pausePressed = false; return v; },
    consumeMute() { const v = this.mutePressed; this.mutePressed = false; return v; },
    consumeClick() { const p = this.clickPoint; this.clickPoint = null; return p; },
  };

  function recomputeMove() {
    const left = keys.has('arrowleft') || keys.has('a');
    const right = keys.has('arrowright') || keys.has('d');
    const up = keys.has('arrowup') || keys.has('w');
    const down = keys.has('arrowdown') || keys.has('s');
    input.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    input.moveY = (down ? 1 : 0) - (up ? 1 : 0);
    if (input.moveX !== 0 && input.moveY !== 0) {
      input.moveX *= Math.SQRT1_2;
      input.moveY *= Math.SQRT1_2;
    }
    input.sprint = keys.has('shift');
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ') input.shootPressed = true;
    if (key === 'x' || key === 'k') input.passPressed = true;
    if (key === 'c' || key === 'z') input.tacklePressed = true;
    if (key === 'enter') input.startPressed = true;
    if (key === 'p') input.pausePressed = true;
    if (key === 'm') input.mutePressed = true;
    recomputeMove();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    recomputeMove();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    recomputeMove();
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.clickPoint = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  });
  return input;
}
