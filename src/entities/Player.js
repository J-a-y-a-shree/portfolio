// src/entities/Player.js
import { DIAGONAL_FACTOR } from "../constants.js";
import {
  store,
  isSocialModalVisibleAtom,
  isEmailModalVisibleAtom,
  isProjectModalVisibleAtom,
} from "../store.js";

export default function makePlayer(k, posVec2, speed = 140) {
  // Start with the real sprite; if missing, fall back to a visible rect
  let drawComp;
  try {
    drawComp = k.sprite("idle-right"); // should exist after preload
  } catch {
    console.warn("[player] idle-right missing at construct time; using fallback rect");
    drawComp = k.rect(20, 20);
  }

const player = k.add([
  drawComp,
  k.scale(8),
  k.anchor("center"),
  k.area(),
  k.body(),
  k.pos(posVec2),
  k.z(1000),          // ← keep player above the squares/cards
  "player",
  {
    speed,
    facing: "right",
    direction: k.vec2(0, 0),
    _visualKey: drawComp.id === "sprite" ? "idle-right" : "fallback-rect",
  },
]);
  function useSpriteKey(key) {
    if (player._visualKey === key) return;
    try {
      player.use(k.sprite(key));             // replaces current drawable
      player.scale = k.vec2(8, 8);
      player._visualKey = key;
      // console.debug("[sprite swap] showing", key);
    } catch {
      // key missing → keep current drawable (possibly the fallback rect)
      // console.warn("[sprite swap] missing", key);
    }
  }

  function facingFromDir(dx, dy) {
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax > 0.35 && ay > 0.35) {
      if (dx > 0 && dy > 0) return "right-down";
      if (dx > 0 && dy < 0) return "right-up";
      if (dx < 0 && dy > 0) return "left-down";
      if (dx < 0 && dy < 0) return "left-up";
    }
    if (ax >= ay) return dx > 0 ? "right" : "left";
    return dy > 0 ? "down" : "up";
  }

  const FRAMES = 6;
  const FPS = 12;
  let frame = 0, acc = 0;

  // Show idle-right as soon as we’re added (if we started with fallback)
  player.onAdd(() => useSpriteKey("idle-right"));

  player.onUpdate(() => {
    // --- PAUSE WHEN ANY MODAL IS OPEN ---
    if (
      store.get(isSocialModalVisibleAtom) ||
      store.get(isEmailModalVisibleAtom) ||
      store.get(isProjectModalVisibleAtom)
    ) {
      // Freeze gracefully in idle (and reset walk animation)
      useSpriteKey(`idle-${player.facing}`);
      frame = 0; acc = 0;
      return;
    }

    // --- INPUT ---
    let dx = 0, dy = 0;
    if (k.isKeyDown("left")  || k.isKeyDown("a")) dx -= 1;
    if (k.isKeyDown("right") || k.isKeyDown("d")) dx += 1;
    if (k.isKeyDown("up")    || k.isKeyDown("w")) dy -= 1;
    if (k.isKeyDown("down")  || k.isKeyDown("s")) dy += 1;

    // mouse/touch move if no keyboard input
    if (dx === 0 && dy === 0 && k.isMouseDown()) {
      const v = k.toWorld(k.mousePos()).sub(player.pos);
      if (v.len() > 1e-3) { dx = v.x; dy = v.y; }
    }

    if (dx !== 0 || dy !== 0) {
      // move with dt, keep diagonal speed consistent if you want that
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      const s = player.speed * (dx && dy ? DIAGONAL_FACTOR : 1) * k.dt();
      player.pos.x += dx * s;
      player.pos.y += dy * s;

      // update facing + animate
      const f = facingFromDir(dx, dy);
      player.facing = f;
      player.direction = k.vec2(dx, dy);

      acc += k.dt();
      const step = 1 / FPS;
      while (acc >= step) { acc -= step; frame = (frame + 1) % FRAMES; }

      useSpriteKey(`walk-${f}-${frame + 1}`); // walk-right-1..6, etc.
    } else {
      useSpriteKey(`idle-${player.facing}`);
      frame = 0; acc = 0;
    }
  });

  return player;
}
