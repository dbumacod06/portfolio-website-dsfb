import { CYAN, GOLD, TAU } from './lines';
import { work } from './workPlace';

/*
 * One quiet drawing per section, all in the hero's gold line and cyan energy.
 * build() gets the size, a way to find elements, and returns
 *   lines   what is engraved: { points, alpha }, and `carries` if energy runs on it
 *   fade    [x, y, inner, outer]: the drawing is full inside, gone outside
 *   live    optional extra drawing each frame
 *   choose  optional: which line the next pulse takes
 * and ink is how strongly the lines are engraved.
 */

const ring = (x, y, r, notch) => {
  const gap = Math.min(16 / r, 0.3);
  const arc = Array.from({ length: 121 }, (_, i) => {
    const angle = notch + gap + ((TAU - gap * 2) * i) / 120;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });
  const tip = [x + Math.cos(notch) * (r + 14), y + Math.sin(notch) * (r + 14)];
  return [tip, ...arc, tip];
};

/* Work: conduits falling past the jobs, and a gauge behind the gates that turns with them. */
const conduits = {
  motes: { density: 26000, rise: 7, gold: 0.25 },
  pulseEvery: 1.1,
  speed: [150, 260],
  ink: 0.52,
  build({ width, height, find }) {
    const lines = [];
    const run = (x, bend, side, alpha) => {
      const jog = 46 * side;
      lines.push({
        points: [[x, 0], [x, height * bend], [x + jog, height * bend + 46], [x + jog, height]],
        alpha,
        carries: true,
      });
    };
    const pitch = Math.max(width * 0.018, 16);
    [0, 1, 2, 4].forEach((i) => {
      run(width * 0.035 + i * pitch, 0.62 - i * 0.05, -1, 0.75 - i * 0.12);
      run(width * 0.965 - i * pitch, 0.3 + i * 0.05, 1, 0.75 - i * 0.12);
    });
    // Between the list and the gates, when they sit side by side.
    if (width > height) [0, 1, 2].forEach((i) => run(width * 0.5 + i * pitch, 0.16 + i * 0.04, 1, 0.3));
    const gates = find('.gates-view');

    return {
      lines,
      fade: [width / 2, height / 2, width * 0.3, width * 0.75],
      live(ctx) {
        const { x, y } = gates;
        const r = Math.min(gates.width * 0.52, height * 0.44);
        ctx.lineWidth = 1;
        for (let i = 0; i < 180; i++) {
          const angle = (i / 180) * TAU - work.place * 0.22;
          const long = i % 6 === 0;
          const inner = r * (long ? 0.95 : 0.975);
          ctx.strokeStyle = `rgba(${GOLD}, ${long ? 0.42 : 0.22})`;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
          ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
          ctx.stroke();
        }
      },
    };
  },
};

/* Projects: a wall engraved with hexagons that warm up around the cursor. */
const vault = {
  motes: { density: 21000, rise: 16, gold: 0.92 },
  ink: 0.3,
  build({ width, height }) {
    const size = Math.min(Math.max(width * 0.032, 34), 62);
    const stepX = size * Math.sqrt(3);
    const stepY = size * 1.5;
    const cells = [];
    for (let row = 0; row * stepY < height + size; row++) {
      for (let col = 0; col * stepX < width + stepX; col++) {
        cells.push({ x: col * stepX + (row % 2 ? stepX / 2 : 0), y: row * stepY, seed: Math.random(), heat: 0 });
      }
    }
    const corner = (x, y, i, r) => [x + Math.sin((i * TAU) / 6) * r, y - Math.cos((i * TAU) / 6) * r];
    // Half the sides of each cell; the neighbours draw the others.
    const lines = cells.map(({ x, y }) => ({
      points: [0, 1, 2, 3].map((i) => corner(x, y, i, size)),
      alpha: 0.42,
    }));
    const hexagon = (ctx, { x, y }, r) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx[i ? 'lineTo' : 'moveTo'](...corner(x, y, i, r));
      ctx.closePath();
    };

    return {
      lines,
      fade: null,
      live(ctx, { time, dt, pointer }) {
        cells.forEach((cell) => {
          const near = pointer ? Math.max(0, 1 - Math.hypot(cell.x - pointer.x, cell.y - pointer.y) / 230) : 0;
          cell.heat += (near - cell.heat) * Math.min(dt * (near > cell.heat ? 9 : 1.6), 1);
          // A few cells breathe on their own.
          const ember = cell.seed > 0.93 ? Math.max(0, Math.sin(time * 0.5 + cell.seed * 900)) * 0.4 : 0;
          const heat = Math.max(cell.heat, ember);
          if (heat < 0.02) return;
          hexagon(ctx, cell, size - 4);
          ctx.fillStyle = `rgba(${GOLD}, ${heat * 0.085})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${GOLD}, ${heat * 0.5})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      },
    };
  },
};

/* Expertise: circuits leading out of the dial, one bundle per discipline. */
const circuits = {
  motes: { density: 24000, rise: 8, gold: 0.15 },
  pulseEvery: 0.8,
  speed: [190, 320],
  ink: 0.4,
  build({ width, find }) {
    const dial = find('.dial-view');
    const r = dial.width / 2;
    const { x, y } = dial;
    const lines = [];
    // Same order as the skill groups: top left, top right, bottom left, bottom right.
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      [0, 1, 2].forEach((i) => {
        const bend = r * (1.12 + i * 0.1);
        lines.push({
          points: [
            [x + sx * r * (0.76 + i * 0.05), y + sy * r * (0.76 - i * 0.1)],
            [x + sx * bend, y + sy * (bend - i * r * 0.2)],
            [x + sx * (bend + r * 0.16), y + sy * bend],
            [x + sx * width, y + sy * bend],
          ],
          alpha: 0.85 - i * 0.2,
          carries: true,
        });
      });
    });
    [1.75, 1.82, 2.6, 3.5].forEach((k, i) =>
      lines.push({ points: ring(x, y, r * k, i % 2 ? Math.PI : 0), alpha: 0.42 - i * 0.05 }),
    );
    const view = dial.element;

    return {
      lines,
      fade: [x, y, r * 1.4, Math.max(width * 0.62, r * 3)],
      quiet: ['.skill-group'],
      choose: () => {
        const group = view.dataset.active;
        return (group === '' ? Math.floor(Math.random() * 4) : Number(group)) * 3 + Math.floor(Math.random() * 3);
      },
      hurry: () => view.dataset.active !== '',
      live(ctx, { time }) {
        ctx.strokeStyle = `rgba(${CYAN}, 0.2)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 120; i++) {
          const angle = (i / 120) * TAU + time * 0.025;
          const to = r * (i % 10 ? 1.94 : 1.99);
          ctx.moveTo(x + Math.cos(angle) * r * 1.9, y + Math.sin(angle) * r * 1.9);
          ctx.lineTo(x + Math.cos(angle) * to, y + Math.sin(angle) * to);
        }
        ctx.stroke();
      },
    };
  },
};

/* Contact: a signal going out from the portrait. */
const signal = {
  motes: { density: 19000, rise: 13, gold: 0.2 },
  ink: 0.4,
  build({ width, find }) {
    const portrait = find('.portrait');
    const { x, y } = portrait;
    const r = portrait.width / 2;
    const reach = Math.max(width * 0.55, r * 4);
    const lines = [1.4, 2.6, 2.7, 3.9, 5.4, 5.55].map((k, i) => ({
      points: ring(x, y, r * k, Math.PI / 2),
      alpha: 0.62 - i * 0.06,
    }));

    return {
      lines,
      fade: [x, y, r * 1.5, reach],
      quiet: ['.contact > p', '.email', '.contact > :last-child'],
      live(ctx, { time }) {
        for (let i = 0; i < 3; i++) {
          const t = (time / 9 + i / 3) % 1;
          ctx.strokeStyle = `rgba(${CYAN}, ${Math.sin(t * Math.PI) * (1 - t) * 0.5})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ring(x, y, r * 1.2 + t * reach * 0.8, Math.PI / 2).forEach((p, j) => ctx[j ? 'lineTo' : 'moveTo'](...p));
          ctx.stroke();
        }
      },
    };
  },
};

export const MOTIFS = { work: conduits, projects: vault, expertise: circuits, contact: signal };
