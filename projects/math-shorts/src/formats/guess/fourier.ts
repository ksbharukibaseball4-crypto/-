import type { Pt } from './shapes';

export type Term = { k: number; re: number; im: number; amp: number };
export type Epicycles = { terms: Term[]; trail: Pt[] };

/** Resample a closed polygon to n points spaced evenly along its length. */
export const resample = (pts: Pt[], n: number): Pt[] => {
  const seg: number[] = []; let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push(l); total += l;
  }
  const out: Pt[] = []; let i = 0, acc = 0;
  for (let j = 0; j < n; j++) {
    const d = (j / n) * total;
    while (acc + seg[i] < d) { acc += seg[i]; i++; }
    const a = pts[i], b = pts[(i + 1) % pts.length], u = seg[i] ? (d - acc) / seg[i] : 0;
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return out;
};

/**
 * DFT for k = -K..K. Terms are sorted by amplitude (k = 0, the centre, stays first);
 * circles smaller than minAmp (in output pixels) are dropped.
 */
export const buildEpicycles = (pts: Pt[], opts: { N: number; K: number; scale: number; cx: number; cy: number; startFrac: number; minAmp: number; trailSteps: number }): Epicycles => {
  const { N, K, scale, cx, cy, startFrac, minAmp, trailSteps } = opts;
  let z = resample(pts, N);
  const off = Math.floor(startFrac * N) % N;                       // where the drawing starts
  z = [...z.slice(off), ...z.slice(0, off)].map(([x, y]) => [cx + (x - 100) * scale, cy + (y - 100) * scale] as Pt);
  const terms: Term[] = [];
  for (let k = -K; k <= K; k++) {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const a = (-2 * Math.PI * k * n) / N, c = Math.cos(a), s = Math.sin(a);
      re += z[n][0] * c - z[n][1] * s; im += z[n][0] * s + z[n][1] * c;
    }
    re /= N; im /= N;
    terms.push({ k, re, im, amp: Math.hypot(re, im) });
  }
  const centre = terms.find((t) => t.k === 0)!;
  const rest = terms.filter((t) => t.k !== 0 && t.amp >= minAmp).sort((a, b) => b.amp - a.amp);
  const sorted = [centre, ...rest];
  const trail: Pt[] = [];
  for (let i = 0; i <= trailSteps; i++) trail.push(tip(sorted, (i / trailSteps) * Math.PI * 2));
  return { terms: sorted, trail };
};

/** Joint positions of the chain at angle th (first = centre, last = pen tip). */
export const joints = (terms: Term[], th: number): Pt[] => {
  let x = 0, y = 0; const out: Pt[] = [];
  for (const t of terms) {
    const c = Math.cos(t.k * th), s = Math.sin(t.k * th);
    x += t.re * c - t.im * s; y += t.re * s + t.im * c; out.push([x, y]);
  }
  return out;
};
const tip = (terms: Term[], th: number): Pt => { const j = joints(terms, th); return j[j.length - 1]; };
