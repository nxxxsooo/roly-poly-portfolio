/** How long the navigation drop takes to reach the tapped item and come to rest. */
const SLIDE_MS = 500;
let slideEnd = 0;

export function startNavSlide() {
  slideEnd = performance.now() + SLIDE_MS;
}

/** Heavy page setup (the 3D scenes) waits for this, so it cannot drop frames of the slide. Immediate on a direct visit. */
export function navSlideDone(): Promise<void> {
  const left = slideEnd - performance.now();
  return left > 0 ? new Promise((resolve) => setTimeout(resolve, left)) : Promise.resolve();
}
