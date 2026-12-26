import { useEffect, useRef } from 'react';
import { CYAN, GOLD, TAU, lengthOf, pointAt } from './lines';
import { MOTIFS } from './motifs';

const trace = (ctx, points) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
};

// The engraving is drawn once per size; only dust, energy and the motif's own
// moving part are redrawn, and only while the section is on screen.
function start(root, base, front, motif) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const engraving = base.getContext('2d');
  const ctx = front.getContext('2d');
  const section = root.closest('[data-section]');
  let size = { width: 0, height: 0 };
  let scene = null;
  let carriers = [];
  let pockets = [];
  let motes = [];
  let pulses = [];
  let pointer = null;
  let time = 0;
  let last = 0;
  let nextPulse = 0.6;
  let frame = 0;
  let visible = false;

  // Rubs a drawing out towards the edge of its reach and behind any words.
  const soften = (target, strength) => {
    target.save();
    if (scene.fade) {
      const [x, y, inner, outer] = scene.fade;
      const fade = target.createRadialGradient(x, y, inner, x, y, outer);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, 'transparent');
      target.globalCompositeOperation = 'destination-in';
      target.fillStyle = fade;
      target.fillRect(0, 0, size.width, size.height);
    }
    target.globalCompositeOperation = 'destination-out';
    pockets.forEach(({ x, y, width, height }) => {
      target.save();
      target.translate(x, y);
      target.scale(width * 0.62 + 20, height * 0.62 + 24);
      const pocket = target.createRadialGradient(0, 0, 0, 0, 0, 1);
      pocket.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      pocket.addColorStop(0.65, `rgba(0, 0, 0, ${strength * 0.85})`);
      pocket.addColorStop(1, 'transparent');
      target.fillStyle = pocket;
      target.fillRect(-1, -1, 2, 2);
      target.restore();
    });
    target.restore();
  };

  const measure = () => {
    const frameBox = root.getBoundingClientRect();
    const { width, height } = frameBox;
    if (!width || !height) return;
    size = { width, height };
    const ratio = Math.min(window.devicePixelRatio, width > 1700 ? 1.5 : 2);
    [base, front].forEach((canvas) => {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
    });
    const locate = (element) => {
      const box = element.getBoundingClientRect();
      return {
        element,
        x: box.left - frameBox.left + box.width / 2,
        y: box.top - frameBox.top + box.height / 2,
        width: box.width,
        height: box.height,
      };
    };
    scene = motif.build({ width, height, find: (selector) => locate(section.querySelector(selector)) });
    pockets = (scene.quiet ?? []).flatMap((selector) => [...section.querySelectorAll(selector)].map(locate));
    carriers = scene.lines.filter((line) => line.carries).map(({ points }) => ({ points, length: lengthOf(points) }));
    pulses = [];

    const { density, gold } = motif.motes;
    motes = Array.from({ length: Math.round(Math.min(Math.max((width * height) / density, 16), 80)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      depth: 0.3 + Math.random() ** 2 * 0.7,
      phase: Math.random() * TAU,
      color: Math.random() < gold ? GOLD : CYAN,
    }));

    engraving.lineWidth = 1;
    scene.lines.forEach(({ points, alpha }) => {
      engraving.strokeStyle = `rgba(${GOLD}, ${alpha * motif.ink})`;
      trace(engraving, points);
      engraving.stroke();
    });
    soften(engraving, 0.85);
    if (still) {
      scene.live?.(ctx, { time: 0, dt: 0, pointer: null });
      soften(ctx, 0.8);
    }
  };

  const draw = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    const { width, height } = size;
    ctx.clearRect(0, 0, width, height);
    scene.live?.(ctx, { time, dt, pointer });

    if (carriers.length && time > nextPulse) {
      const [slow, fast] = motif.speed;
      const index = scene.choose ? scene.choose() : Math.floor(Math.random() * carriers.length);
      const hurry = scene.hurry?.() ? 0.35 : 1;
      pulses.push({ line: carriers[index], at: 0, speed: (slow + Math.random() * (fast - slow)) / Math.sqrt(hurry) });
      nextPulse = time + motif.pulseEvery * hurry * (0.6 + Math.random() * 0.8);
    }
    pulses = pulses.filter((pulse) => pulse.at < pulse.line.length);
    pulses.forEach((pulse) => {
      pulse.at += pulse.speed * dt;
      for (let i = 0; i < 14; i++) {
        const back = pulse.at - i * 6;
        if (back < 0) break;
        const [x, y] = pointAt(pulse.line.points, back);
        const dot = i === 0 ? 3 : 2;
        ctx.fillStyle = `rgba(${CYAN}, ${(1 - i / 14) ** 2 * 0.8})`;
        ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      }
    });

    motes.forEach((mote) => {
      mote.x += Math.sin(time * 0.3 + mote.phase) * 5 * mote.depth * dt;
      mote.y -= motif.motes.rise * mote.depth * dt;
      if (mote.y < -6) { mote.y = height + 6; mote.x = Math.random() * width; }
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.1 + mote.phase * 3);
      ctx.fillStyle = `rgba(${mote.color}, ${0.12 + mote.depth * 0.42 * twinkle})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, 0.5 + mote.depth * 1.25, 0, TAU);
      ctx.fill();
    });
    soften(ctx, 0.7);
  };

  const loop = (now) => {
    draw(now);
    frame = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (still || !visible || !scene || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse' || !visible) return;
    const box = root.getBoundingClientRect();
    pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const resizer = new ResizeObserver(() => {
    measure();
    run();
  });
  resizer.observe(root);
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  watcher.observe(root);
  document.addEventListener('visibilitychange', run);
  window.addEventListener('pointermove', onPointer, { passive: true });

  return () => {
    cancelAnimationFrame(frame);
    resizer.disconnect();
    watcher.disconnect();
    document.removeEventListener('visibilitychange', run);
    window.removeEventListener('pointermove', onPointer);
  };
}

const SectionBackdrop = ({ motif }) => {
  const root = useRef(null);
  const base = useRef(null);
  const front = useRef(null);
  useEffect(() => start(root.current, base.current, front.current, MOTIFS[motif]), [motif]);

  return (
    <div className={`backdrop backdrop-${motif}`} ref={root} aria-hidden="true">
      <canvas ref={base} />
      <canvas ref={front} />
    </div>
  );
};

export default SectionBackdrop;
