// Starlight Drift — keyboard and mouse. One job: turn player input into
// intents the game loop reads: thrust direction, a clicked waypoint, and
// one-shot actions (scan, restart, mute).
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, worldX: 0, worldY: 0 },
    pressed: new Set(),   // one-shot keys, consumed by the loop each frame
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  window.addEventListener('keydown', (e) => {
    // Every fresh keypress is a one-shot event too, so "press any key to
    // launch" on the title screen really means any key.
    if (!e.repeat) input.pressed.add(e.code);
    if (KEYMAP[e.code]) {
      input.keys.add(KEYMAP[e.code]);
      e.preventDefault();
    }
    if (e.code === 'Escape') input.pressed.add(e.code);
    if (e.code === 'KeyE' || e.code === 'KeyR' || e.code === 'KeyM' || e.code === 'Space') {
      if (!e.repeat) input.pressed.add(e.code);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) input.keys.delete(KEYMAP[e.code]);
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) input.mouse.clicked = true;
  });

  return input;
}

// The thrust direction the held keys ask for, or null when idle.
export function thrustDirection(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('up')) dy -= 1;
  if (input.keys.has('down')) dy += 1;
  if (input.keys.has('left')) dx -= 1;
  if (input.keys.has('right')) dx += 1;
  if (dx === 0 && dy === 0) return null;
  return Math.atan2(dy, dx);
}

export function consumePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}
