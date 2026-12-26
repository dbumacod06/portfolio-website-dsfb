import { useEffect } from 'react';
import { loadBaybayin } from './baybayin';

// three.js loads after the text has painted. Without WebGL the page keeps its
// line-art gates (see .fallback in hexcore.css) and nothing else changes.
export default function useHexcoreScene() {
  useEffect(() => {
    let stop;
    let cancelled = false;
    const root = document.documentElement;

    Promise.all([import('./scene'), loadBaybayin()])
      .then(([{ createHexcoreScene }]) => {
        if (cancelled) return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        stop = createHexcoreScene({ still });
        root.classList.add('has-3d');
      })
      .catch(() => root.classList.remove('has-3d'));

    return () => {
      cancelled = true;
      stop?.();
      root.classList.remove('has-3d');
    };
  }, []);
}
