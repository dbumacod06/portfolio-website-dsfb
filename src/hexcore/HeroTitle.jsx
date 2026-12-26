import { useEffect, useRef, useState } from 'react';
import { WAVE_SPEED, WAVE_START, measureCore, onHexcore } from './heroWave';

const REACH = 130; // px around the cursor that lights letters

const WORDS = ['Software', 'Data', 'AI'];
const HOLD = 2800; // ms each word stays
const LEAVE = 320; // ms it takes to clear, as in hexcore.css

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const Letters = ({ children: word, from = 0 }) => (
  <span className="hero-word">
    {[...word].map((letter, i) => (
      <span key={i} className="letter" style={{ '--i': from + i }}>{letter}</span>
    ))}
  </span>
);

// "Software Engineering", then Data, then AI. Letters are separate so the
// shockwave can pass through them one at a time. Screen readers get the whole
// title once, and with reduced motion all three words simply stand there.
const HeroTitle = () => {
  const root = useRef(null);
  const [still] = useState(reduced);
  const [turn, setTurn] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (still || held) return undefined;
    const timer = leaving
      ? setTimeout(() => {
          setTurn((n) => n + 1);
          setLeaving(false);
        }, LEAVE)
      : setTimeout(() => setLeaving(true), HOLD);
    return () => clearTimeout(timer);
  }, [still, held, leaving, turn]);

  useEffect(() => {
    if (still) return undefined;
    // Looked up each time, because the first word keeps changing.
    const current = () => [...root.current.querySelectorAll('.letter')];
    const centre = (letter) => {
      const box = letter.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    };

    const ripple = () => {
      const core = measureCore();
      current().forEach((letter) => {
        const { x, y } = centre(letter);
        const dx = x - core.x;
        const dy = y - core.y;
        const distance = Math.hypot(dx, dy) || 1;
        letter.animate(
          [
            {
              transform: `translate(${(dx / distance) * 7}px, ${(dy / distance) * 7}px)`,
              color: '#8ff5ea',
              textShadow: '0 0 22px rgba(71, 228, 213, 0.75)',
              offset: 0.18,
              easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
            },
          ],
          { duration: 950, delay: Math.max(0, ((distance - core.unit * WAVE_START) / WAVE_SPEED) * 1000) },
        );
      });
    };

    const light = (e) => {
      if (e.pointerType !== 'mouse') return;
      const box = root.current.getBoundingClientRect();
      const far =
        e.clientX < box.left - REACH || e.clientX > box.right + REACH ||
        e.clientY < box.top - REACH || e.clientY > box.bottom + REACH;
      current().forEach((letter) => {
        if (far) {
          letter.style.removeProperty('--near');
          return;
        }
        const { x, y } = centre(letter);
        const near = Math.max(0, 1 - Math.hypot(e.clientX - x, e.clientY - y) / REACH);
        letter.style.setProperty('--near', near.toFixed(3));
      });
    };

    const stop = onHexcore({ burst: ripple });
    window.addEventListener('pointermove', light, { passive: true });
    return () => {
      stop();
      window.removeEventListener('pointermove', light);
    };
  }, [still]);

  const word = turn % WORDS.length;
  return (
    <h1 ref={root} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
      <span className="sr-only">Software, Data and AI Engineering</span>
      <span aria-hidden="true">
        <span key={turn} className={`hero-turn${leaving ? ' is-leaving' : ''}${turn ? ' is-next' : ''}`} data-word={word}>
          {still ? 'Software, Data and AI' : <Letters>{WORDS[word]}</Letters>}
        </span>
        <Letters from={WORDS[0].length}>Engineering</Letters>
      </span>
    </h1>
  );
};

export default HeroTitle;
