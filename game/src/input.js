// Mallowmere Garden — input: keyboard and mouse, nothing else.
// Keys are read as a held set (movement) plus edge-triggered actions
// (tool keys, end day, pause); clicks are queued with canvas coordinates
// for the main loop to hit-test against the renderer's regions.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_HELP = 16;
export const ACTION_CYCLE_SEED = 32;
export const ACTION_SELL = 64;

const TOOL_KEYS = { Digit1: 'hoe', Digit2: 'seeds', Digit3: 'water', Digit4: 'harvest' };

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  const mouse = { x: 0, y: 0, inside: false };

  function keyName(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(keyName(event));
    held.add(keyName(event));
  });
  window.addEventListener('keyup', (event) => {
    held.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    held.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
      button: event.button,
    });
  });

  /** -1, 0 or 1 on each axis from WASD / arrow keys. */
  function direction() {
    const left = held.has('ArrowLeft') || held.has('KeyA');
    const right = held.has('ArrowRight') || held.has('KeyD');
    const up = held.has('ArrowUp') || held.has('KeyW');
    const down = held.has('ArrowDown') || held.has('KeyS');
    return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
  }

  /** Edge-triggered actions since the last call, plus any tool key pressed. */
  function takeActions() {
    let actions = 0;
    let tool = null;
    for (const code of pressed) {
      if (code === 'Space' || code === 'Enter') actions |= ACTION_CONFIRM;
      else if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
      else if (code === 'KeyN') actions |= ACTION_END_DAY;
      else if (code === 'KeyM') actions |= ACTION_MUTE;
      else if (code === 'KeyH') actions |= ACTION_HELP;
      else if (code === 'KeyQ' || code === 'Tab') actions |= ACTION_CYCLE_SEED;
      else if (code === 'KeyV') actions |= ACTION_SELL;
      else if (TOOL_KEYS[code]) tool = TOOL_KEYS[code];
    }
    pressed.clear();
    return { actions, tool };
  }

  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }

  return { direction, takeActions, takeClicks, mouse, held };
}
