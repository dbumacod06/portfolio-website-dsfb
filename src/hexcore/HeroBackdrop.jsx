import { useEffect, useRef } from 'react';
import { WAVE_SPEED, WAVE_START, measureCore, onHexcore } from './heroWave';
import { CYAN, GOLD, TAU, lengthOf, pointAt } from './lines';

// Everything is measured in core units from the centre of the Hexcore, so the
// drawing always grows out of it whatever the window size.
const RINGS = [
  { r: 3.05, width: 1.25, alpha: 1, notch: Math.PI },
  { r: 3.2, width: 0.75, alpha: 0.5, notch: Math.PI },
  { r: 4.75, width: 1, alpha: 0.7, notch: Math.PI / 2 },
  { r: 6.9, width: 1.25, alpha: 0.8, notch: Math.PI },
  { r: 7.08, width: 0.75, alpha: 0.45, notch: Math.PI },
  { r: 9.6, width: 1, alpha: 0.6, notch: Math.PI / 2 },
];
const QUARTER = [
  [[3.2, 0.42], [4.5, 0.42], [5.3, 1.22], [16, 1.22]],
  [[2.8, 1.55], [3.75, 1.55], [5.1, 2.9], [16, 2.9]],
  [[1.95, 2.55], [2.75, 3.35], [2.75, 4.3], [3.7, 5.25], [3.7, 12]],
  [[0.5, 3.18], [0.5, 4.1], [1.3, 4.9], [1.3, 12]],
];
const CIRCUITS = [[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([sx, sy]) =>
  QUARTER.map((line) => line.map(([x, y]) => [x * sx, y * sy])),
);

const LENGTHS = CIRCUITS.map(lengthOf);

function traceRing(ctx, { r, notch }, core) {
  const gap = Math.asin(0.16 / r);
  const at = (angle, radius) => [core.x + Math.cos(angle) * radius * core.unit, core.y + Math.sin(angle) * radius * core.unit];
  ctx.beginPath();
  ctx.arc(core.x, core.y, r * core.unit, notch + gap, notch - gap + TAU);
  ctx.lineTo(...at(notch, r + 0.14));
  ctx.closePath();
}

function traceCircuit(ctx, line, core) {
  ctx.beginPath();
  line.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](core.x + x * core.unit, core.y + y * core.unit));
}

const HeroBackdrop = () => {
  const root = useRef(null);
  const drawing = useRef(null);
  const live = useRef(null);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const base = drawing.current.getContext('2d');
    const ctx = live.current.getContext('2d');
    let width = 0;
    let height = 0;
    let core = { x: 0, y: 0, unit: 100 };
    let copy = { x: 0, y: 0, rx: 1, ry: 1 };
    let motes = [];
    let pulses = [];
    let waves = [];
    let frame = 0;
    let last = 0;
    let time = 0;
    let nextPulse = 1.4;
    let pull = 0;
    const lean = { x: 0, y: 0, tx: 0, ty: 0 };

    const strokeAll = (target, style, strength) => {
      target.strokeStyle = style;
      RINGS.forEach((ring) => {
        target.globalAlpha = ring.alpha * strength;
        target.lineWidth = ring.width;
        traceRing(target, ring, core);
        target.stroke();
      });
      target.lineWidth = 1;
      CIRCUITS.forEach((line, i) => {
        target.globalAlpha = (i % 2 ? 0.75 : 0.5) * strength;
        traceCircuit(target, line, core);
        target.stroke();
      });
      target.globalAlpha = 1;
    };

    // Clears a soft pocket behind the words so nothing competes with reading.
    const quiet = (target, strength) => {
      target.save();
      target.globalCompositeOperation = 'destination-out';
      target.translate(copy.x, copy.y);
      target.scale(copy.rx, copy.ry);
      const pocket = target.createRadialGradient(0, 0, 0, 0, 0, 1);
      pocket.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      pocket.addColorStop(0.6, `rgba(0, 0, 0, ${strength * 0.85})`);
      pocket.addColorStop(1, 'rgba(0, 0, 0, 0)');
      target.fillStyle = pocket;
      target.fillRect(-1, -1, 2, 2);
      target.restore();
    };

    const drawBase = () => {
      base.clearRect(0, 0, width, height);
      const fade = base.createRadialGradient(core.x, core.y, core.unit * 2.4, core.x, core.y, core.unit * 11);
      fade.addColorStop(0, `rgba(${GOLD}, 0.5)`);
      fade.addColorStop(0.35, `rgba(${GOLD}, 0.32)`);
      fade.addColorStop(1, `rgba(${GOLD}, 0)`);
      strokeAll(base, fade, 1);
      // Joints where each circuit bends.
      base.fillStyle = fade;
      CIRCUITS.forEach((line) =>
        line.slice(1, -1).forEach(([x, y]) => {
          base.save();
          base.translate(core.x + x * core.unit, core.y + y * core.unit);
          base.rotate(Math.PI / 4);
          base.fillRect(-2.5, -2.5, 5, 5);
          base.restore();
        }),
      );
      quiet(base, 0.88);
    };

    const measure = () => {
      const frameBox = root.current.getBoundingClientRect();
      width = frameBox.width;
      height = frameBox.height;
      const ratio = Math.min(window.devicePixelRatio, width > 1700 ? 1.5 : 2);
      [drawing.current, live.current].forEach((canvas) => {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
      });
      const box = measureCore();
      core = { x: box.x - frameBox.left, y: box.y - frameBox.top, unit: box.unit };
      const words = document.querySelector('.hero-copy').getBoundingClientRect();
      copy = {
        x: words.left - frameBox.left + words.width * 0.44,
        y: words.top - frameBox.top + words.height / 2,
        rx: words.width * 0.72,
        ry: words.height * 0.85,
      };
      const count = Math.round(Math.min(Math.max((width * height) / 17000, 26), 95));
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0,
        vy: 0,
        depth: 0.3 + Math.random() ** 2 * 0.7,
        phase: Math.random() * TAU,
        gold: Math.random() < 0.3,
      }));
      drawBase();
    };

    const sendPulse = (line, speed) => pulses.push({ line, at: 0, speed });

    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;
      ctx.clearRect(0, 0, width, height);

      lean.x += (lean.tx - lean.x) * Math.min(dt * 3, 1);
      lean.y += (lean.ty - lean.y) * Math.min(dt * 3, 1);
      const shift = `translate3d(${(-lean.x * 9).toFixed(2)}px, ${(-lean.y * 9).toFixed(2)}px, 0)`;
      drawing.current.style.transform = shift;
      live.current.style.transform = shift;

      // A slow dial of tick marks between the two inner rings.
      ctx.save();
      ctx.translate(core.x, core.y);
      ctx.rotate(time * 0.03);
      ctx.strokeStyle = `rgba(${GOLD}, 0.26)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 96; i++) {
        const angle = (i / 96) * TAU;
        const from = core.unit * 3.42;
        const to = core.unit * (i % 8 ? 3.5 : 3.62);
        ctx.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
        ctx.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
      }
      ctx.stroke();
      ctx.restore();

      waves = waves.filter((wave) => wave.r < Math.hypot(width, height));
      waves.forEach((wave) => {
        wave.before = wave.r;
        wave.r += WAVE_SPEED * dt;
        // The same lines again, lit only in a band around the wavefront.
        const outer = wave.r + 60;
        const band = 330;
        const lit = ctx.createRadialGradient(core.x, core.y, Math.max(outer - band, 0), core.x, core.y, outer);
        const power = Math.max(0.25, 1 - wave.r / (core.unit * 12));
        lit.addColorStop(0, `rgba(${CYAN}, 0)`);
        lit.addColorStop(0.8, `rgba(${CYAN}, ${0.85 * power})`);
        lit.addColorStop(1, `rgba(${CYAN}, 0)`);
        strokeAll(ctx, lit, 1);
      });

      if (time > nextPulse) {
        sendPulse(Math.floor(Math.random() * CIRCUITS.length), 2.6 + Math.random() * 1.6);
        nextPulse = time + 0.7 + Math.random() * 1.1;
      }
      pulses = pulses.filter((pulse) => pulse.at < Math.min(LENGTHS[pulse.line], 11));
      pulses.forEach((pulse) => {
        pulse.at += pulse.speed * dt;
        const line = CIRCUITS[pulse.line];
        const fade = Math.max(0, 1 - pulse.at / 11);
        for (let i = 0; i < 12; i++) {
          const back = pulse.at - i * 0.075;
          if (back < 0) break;
          const [x, y] = pointAt(line, back);
          ctx.fillStyle = `rgba(${CYAN}, ${(1 - i / 12) ** 2 * 0.9 * fade})`;
          const size = i === 0 ? 3 : 2;
          ctx.fillRect(core.x + x * core.unit - size / 2, core.y + y * core.unit - size / 2, size, size);
        }
      });

      pull = Math.max(0, pull - dt * 3);
      motes.forEach((mote) => {
        const dx = mote.x - core.x;
        const dy = mote.y - core.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (pull > 0) {
          mote.vx -= (dx / distance) * pull * 260 * mote.depth * dt;
          mote.vy -= (dy / distance) * pull * 260 * mote.depth * dt;
        }
        waves.forEach((wave) => {
          if (distance > wave.before && distance <= wave.r) {
            const push = 230 * mote.depth * Math.max(0.3, 1 - distance / (core.unit * 10));
            mote.vx += (dx / distance) * push;
            mote.vy += (dy / distance) * push;
          }
        });
        const drag = Math.exp(-1.7 * dt);
        mote.vx *= drag;
        mote.vy *= drag;
        mote.x += (mote.vx + Math.sin(time * 0.3 + mote.phase) * 5 * mote.depth) * dt;
        mote.y += (mote.vy - 9 * mote.depth) * dt;
        if (mote.y < -10) { mote.y = height + 8; mote.x = Math.random() * width; }
        if (mote.x < -10) mote.x = width + 8;
        if (mote.x > width + 10) mote.x = -8;

        const energy = Math.min(Math.hypot(mote.vx, mote.vy) / 160, 1);
        const twinkle = 0.55 + 0.45 * Math.sin(time * 1.1 + mote.phase * 3);
        ctx.fillStyle = `rgba(${mote.gold && energy < 0.3 ? GOLD : CYAN}, ${Math.min(0.16 + mote.depth * 0.45 * twinkle + energy * 0.5, 1)})`;
        ctx.beginPath();
        ctx.arc(mote.x - lean.x * mote.depth * 14, mote.y - lean.y * mote.depth * 14, 0.5 + mote.depth * 1.35, 0, TAU);
        ctx.fill();
      });

      quiet(ctx, 0.7);
    };

    const loop = (now) => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    let visible = false;
    const run = () => {
      cancelAnimationFrame(frame);
      if (still || !visible || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const onPointer = (e) => {
      if (e.pointerType !== 'mouse') return;
      lean.tx = (e.clientX / window.innerWidth) * 2 - 1;
      lean.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    // Fonts change the size of the words, and with it the quiet pocket.
    const resizer = new ResizeObserver(measure);
    resizer.observe(root.current);
    resizer.observe(document.querySelector('.hero-copy'));
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    watcher.observe(root.current);
    const stop = still
      ? () => {}
      : onHexcore({
          gather: () => { pull = 1; },
          burst: () => {
            waves.push({ r: core.unit * WAVE_START, before: core.unit * WAVE_START });
            CIRCUITS.forEach((_, i) => i % 2 && sendPulse(i, 5 + Math.random() * 3));
          },
        });
    document.addEventListener('visibilitychange', run);
    window.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      stop();
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  return (
    <div className="hero-backdrop" ref={root} aria-hidden="true">
      <canvas ref={drawing} />
      <canvas ref={live} />
    </div>
  );
};

export default HeroBackdrop;
