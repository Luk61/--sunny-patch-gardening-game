// Keyboard and pointer input. Held keys are read every frame; one-shot
// presses (start, end day, pause, tool keys) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and
// never counted twice. Pointer position is kept in logical field pixels.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;

export const TOOL_HAND = 'hand';
export const TOOL_WATER = 'water';
export const TOOL_SHOVEL = 'shovel';

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const END_DAY = new Set(['KeyN']);
const TOOL_KEYS = { KeyW: TOOL_WATER, KeyS: TOOL_SHOVEL, KeyH: TOOL_HAND };
const SEED_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };

export function createInput(canvas, toField) {
  let actions = 0;
  let toolKey = null;
  let seedKey = -1;
  const pointer = { x: 0, y: 0, inside: false };

  function readPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const point = toField(event.clientX - rect.left, event.clientY - rect.top);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
    return point;
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (TOOL_KEYS[event.code]) {
      toolKey = TOOL_KEYS[event.code];
    } else if (SEED_KEYS[event.code] !== undefined) {
      seedKey = SEED_KEYS[event.code];
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', readPointer);
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });

  return {
    pointer,
    readPointer,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A tool key pressed since the last call, or null. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = null;
      return taken;
    },
    /** A seed number key pressed since the last call, or -1. */
    takeSeedKey() {
      const taken = seedKey;
      seedKey = -1;
      return taken;
    },
  };
}
