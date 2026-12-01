// SPOREWOOD — keyboard and mouse. WASD or arrows to move, E to gather,
// a click to swing the axe, 1–4 to craft and eat, Q for the field guide.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0 },
    click: null,
    pressed: new Set(),
  };
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      e.preventDefault();
    }
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener("keyup", (e) => {
    input.keys.delete(e.key.toLowerCase());
  });
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });
  return input;
}

export function moveAxis(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has("a") || input.keys.has("arrowleft")) x -= 1;
  if (input.keys.has("d") || input.keys.has("arrowright")) x += 1;
  if (input.keys.has("w") || input.keys.has("arrowup")) y -= 1;
  if (input.keys.has("s") || input.keys.has("arrowdown")) y += 1;
  return { x, y };
}

// True once for the frame the key went down, then consumed.
export function wasPressed(input, key) {
  if (input.pressed.has(key)) {
    input.pressed.delete(key);
    return true;
  }
  return false;
}

export function takeClick(input) {
  const click = input.click;
  input.click = null;
  return click;
}

export function endFrame(input) {
  input.pressed.clear();
}
