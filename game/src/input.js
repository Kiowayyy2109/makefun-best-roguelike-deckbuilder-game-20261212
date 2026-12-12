// Mouse + keyboard input, translated into logical 1280x720 coordinates.
import { W, H } from "./config.js";

export function attachInput(canvas, game, handlers) {
  function toLogical(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * W,
      y: ((ev.clientY - rect.top) / rect.height) * H,
    };
  }
  canvas.addEventListener("mousemove", (ev) => {
    const p = toLogical(ev);
    handlers.handleMove(p.x, p.y);
  });
  canvas.addEventListener("click", (ev) => {
    const p = toLogical(ev);
    handlers.handleClick(p.x, p.y);
  });
  canvas.addEventListener("touchstart", (ev) => {
    const touch = ev.touches[0];
    const p = toLogical(touch);
    handlers.handleMove(p.x, p.y);
    handlers.handleClick(p.x, p.y);
    ev.preventDefault();
  }, { passive: false });
  window.addEventListener("keydown", (ev) => {
    if (ev.key === " ") ev.preventDefault();
    handlers.handleKey(ev.key);
  });
  void game;
}
