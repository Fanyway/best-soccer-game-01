// Keyboard and mouse input for Sunset Cup.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    moveX: 0, moveY: 0,
    shootHeld: false, shootReleased: false,
    passPressed: false, sprint: false,
    clickX: null, clickY: null, clickShot: false,
    pausePressed: false, restartPressed: false,
  };

  function recompute() {
    let x = 0, y = 0;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y) || 1;
    input.moveX = x / len; input.moveY = y / len;
    input.sprint = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
    input.shootHeld = input.keys.has('Space');
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === 'KeyX') input.passPressed = true;
    if (e.code === 'KeyP' || e.code === 'Escape') input.pausePressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    recompute();
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (e.code === 'Space') input.shootReleased = true;
    recompute();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.clickShot = true;
  });
  return input;
}

export function endFrame(input) {
  input.shootReleased = false;
  input.passPressed = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.clickShot = false;
}
