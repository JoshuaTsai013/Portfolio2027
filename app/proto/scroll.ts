// Page scroll as a 0-1 value that the 3D scenes read every frame. Module state, because
// the scene reads it inside the render loop rather than through React.
let progress = 0;

export function readProgress(): number {
  return progress;
}

/** Starts tracking window scroll; returns the cleanup. */
export function trackScroll(): () => void {
  const update = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    progress = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0;
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  return () => {
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
  };
}

/** Eases 0-1 with a flat start and end, so the camera rests at each section. */
export function settle(t: number, hold = 0.25): number {
  const x = Math.min(1, Math.max(0, (t - hold) / (1 - 2 * hold)));
  return x * x * (3 - 2 * x);
}
