// Shared by the hero backdrop and the section backdrops.
export const TAU = Math.PI * 2;
export const GOLD = '214, 170, 96';
export const CYAN = '71, 228, 213';

export const lengthOf = (line) =>
  line.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - line[i][0], y - line[i][1]), 0);

export function pointAt(line, distance) {
  let left = distance;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const span = Math.hypot(bx - ax, by - ay);
    if (left <= span) return [ax + ((bx - ax) * left) / span, ay + ((by - ay) * left) / span];
    left -= span;
  }
  return line.at(-1);
}
