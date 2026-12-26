// The Hexcore announces its burst; the backdrop and the name answer it. Both
// time themselves from the same wave so it crosses the page as one thing.
const GATHER = 'hexcore:gather';
const BURST = 'hexcore:burst';

export const WAVE_SPEED = 1300; // px per second
export const WAVE_START = 2.3; // in core units, just outside the rings

export const announceGather = () => window.dispatchEvent(new Event(GATHER));
export const announceBurst = () => window.dispatchEvent(new Event(BURST));

export function onHexcore({ gather, burst }) {
  if (gather) window.addEventListener(GATHER, gather);
  if (burst) window.addEventListener(BURST, burst);
  return () => {
    if (gather) window.removeEventListener(GATHER, gather);
    if (burst) window.removeEventListener(BURST, burst);
  };
}

// Centre of the core and the size of one of its units, in window pixels.
export function measureCore() {
  const box = document.querySelector('.core-view').getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2, unit: box.width / 4.5 };
}
