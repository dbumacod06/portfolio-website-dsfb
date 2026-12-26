import { useEffect, useRef, useState } from 'react';
import { SKILLS } from '../constants/hexcore';

const CIPHER = '/\\|<>+=#:*-';
const SWEEP_STEP = 620; // ms between groups when the section is first reached

const scramble = (length) =>
  Array.from({ length }, () => CIPHER[Math.floor(Math.random() * CIPHER.length)]).join('');

// Plays symbols over each word, settling into the real text left to right. The
// real word is always in the page, so nothing shifts and screen readers never
// meet the symbols.
function decode(group, { stagger, duration }) {
  const words = [...group.querySelectorAll('li')].map((item, i) => ({
    text: item.firstChild.textContent,
    cover: item.lastChild,
    delay: i * stagger,
  }));
  const start = performance.now();
  let lastPaint = 0;
  let frame = 0;
  group.dataset.state = 'decoding';

  const finish = () => {
    cancelAnimationFrame(frame);
    words.forEach(({ cover }) => { cover.textContent = ''; });
    group.dataset.state = 'shown';
  };
  const paint = (now) => {
    const elapsed = now - start;
    if (elapsed > words.at(-1).delay + duration) {
      finish();
      return;
    }
    // Symbols flicker at about 25 a second: fast enough to read as machinery.
    if (now - lastPaint > 40) {
      lastPaint = now;
      words.forEach(({ text, cover, delay }) => {
        const settled = Math.floor(Math.min(Math.max((elapsed - delay) / duration, 0), 1) * text.length);
        cover.textContent = text.slice(0, settled) + scramble(text.length - settled);
      });
    }
    frame = requestAnimationFrame(paint);
  };
  frame = requestAnimationFrame(paint);
  return finish;
}

const Skills = ({ fallback }) => {
  const [active, setActive] = useState(null);
  const root = useRef(null);
  const held = useRef(false); // the reader is choosing, so the sweep must not
  const running = useRef([]);
  const still = useRef(false);

  const play = (index, timing) => {
    if (still.current) return;
    running.current[index]?.();
    running.current[index] = decode(root.current.querySelectorAll('.skill-group')[index], timing);
  };

  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still.current) return undefined;

    const groups = [...root.current.querySelectorAll('.skill-group')];
    const decoding = running.current;
    let timers = [];
    const hide = () => {
      timers.forEach(clearTimeout);
      timers = [];
      decoding.forEach((finish) => finish?.());
      groups.forEach((group) => { group.dataset.state = 'hidden'; });
      if (!held.current) setActive(null);
    };
    const sweep = () => {
      groups.forEach((group, i) => {
        timers.push(setTimeout(() => {
          if (!held.current) setActive(i);
          play(i, { stagger: 45, duration: 420 });
        }, i * SWEEP_STEP));
      });
      timers.push(setTimeout(() => { if (!held.current) setActive(null); }, groups.length * SWEEP_STEP + 500));
    };

    let seen = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!seen && entry.intersectionRatio >= 0.25) {
          seen = true;
          sweep();
        } else if (!entry.isIntersecting) {
          seen = false;
          hide();
        }
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(root.current);
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
      decoding.forEach((finish) => finish?.());
      groups.forEach((group) => { delete group.dataset.state; });
    };
  }, []);

  const choose = (index) => {
    held.current = true;
    if (index === active) return;
    setActive(index);
    play(index, { stagger: 18, duration: 260 });
  };
  const release = () => {
    held.current = false;
    setActive(null);
  };

  return (
    <div className={active === null ? 'skills' : 'skills has-active'} ref={root}>
      <div className="view dial-view" data-view="dial" data-active={active ?? ''}>{fallback}</div>
      {SKILLS.map((group, i) => (
        <div
          key={group.name}
          className={i === active ? 'skill-group is-active' : 'skill-group'}
          onPointerEnter={(e) => e.pointerType === 'mouse' && choose(i)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && release()}
        >
          <h3>
            <button type="button" onClick={() => choose(i)} onFocus={() => choose(i)} onBlur={release}>
              {group.name}
            </button>
          </h3>
          <ul>
            {group.items.map((item) => (
              <li key={item}><span className="word">{item}</span><span className="cover" aria-hidden="true" /></li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default Skills;
