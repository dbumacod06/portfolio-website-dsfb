// Where the reader is in the Work section, as a fractional job index.

// The eased position. The job list writes it and the 3D gates glide along it;
// the descriptions open on their own once their job is nearest.
export const work = { place: 0 };

const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
const smoothstep = (t, from, to) => {
  const x = clamp((t - from) / (to - from), 0, 1);
  return x * x * (3 - 2 * x);
};

// Scroll distance given to each job while the section is pinned, or 0 when the
// window is too short to pin it and the jobs are laid out normally.
export function jobStep(track, count) {
  return (track.offsetHeight - track.firstElementChild.offsetHeight) / count;
}

export function readWorkPlace(track, count) {
  const step = jobStep(track, count);

  if (step > 1) {
    // Rest on a job for most of its step and travel around the changeover.
    const position = -track.getBoundingClientRect().top / step - 0.5;
    const from = Math.floor(position);
    return clamp(from + smoothstep(position - from, 0.12, 0.88), 0, count - 1);
  }

  const middle = window.innerHeight / 2;
  const centers = [...track.querySelectorAll('.job')].map((job) => {
    const box = job.getBoundingClientRect();
    return box.top + box.height / 2;
  });
  const next = centers.findIndex((c) => c > middle);
  if (next === 0) return 0;
  if (next === -1) return count - 1;
  const t = (middle - centers[next - 1]) / (centers[next] - centers[next - 1]);
  return next - 1 + smoothstep(t, 0.12, 0.88);
}
