// Keyboard and mouse input. Tracks held keys, the mouse position in canvas
// pixels, and edge-triggered presses (fire, dock, pause, mute).

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: canvas.width / 2,
    mouseY: canvas.height / 2 - 120,
    mouseDown: false,
    pressed: new Set(),
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });

  function updateMouse(e) {
    const r = canvas.getBoundingClientRect();
    const scaleX = canvas.width / r.width;
    const scaleY = canvas.height / r.height;
    input.mouseX = (e.clientX - r.left) * scaleX;
    input.mouseY = (e.clientY - r.top) * scaleY;
  }

  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mousedown', (e) => {
    updateMouse(e);
    input.mouseDown = true;
    input.pressed.add('Mouse');
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.endFrame = function () {
    input.pressed.clear();
  };

  input.isDown = function (...codes) {
    return codes.some((c) => input.keys.has(c));
  };

  input.wasPressed = function (...codes) {
    return codes.some((c) => input.pressed.has(c));
  };

  return input;
}
