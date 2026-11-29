// input.js — two keyboard control sets on one keyboard, tracked as a set of
// currently held codes plus an edge-triggered set for attacks and start keys
// (an attack fires once per press, movement reads the held set every frame).

export const P1_KEYS = {
  left: "KeyA",
  right: "KeyD",
  jump: "KeyW",
  block: "KeyS",
  punch: "KeyF",
  kick: "KeyG",
  special: "KeyH",
};

export const P2_KEYS = {
  left: "ArrowLeft",
  right: "ArrowRight",
  jump: "ArrowUp",
  block: "ArrowDown",
  punch: "KeyK",
  kick: "KeyL",
  special: "Semicolon",
};

export function createKeyboard() {
  const held = new Set();
  const pressed = new Set();
  window.addEventListener("keydown", (e) => {
    if (e.code.startsWith("Arrow")) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  return {
    held,
    // Consume the edge-triggered presses accumulated since the last frame.
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
  };
}
