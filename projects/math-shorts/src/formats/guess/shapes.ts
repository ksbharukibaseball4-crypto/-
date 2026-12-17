// Shape library: each shape is one closed outline in a 200x200 box (y down).
// Original simple silhouettes only (no existing characters, logos or brands).
export type Pt = [number, number];
export type Shape = { id: string; name: string; color: string; pts: Pt[]; group?: string };  // same group = lookalikes, used as candidates together

const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 24): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as Pt; });

const heart: Pt[] = Array.from({ length: 200 }, (_, i) => {
  const t = (i / 200) * Math.PI * 2;
  return [100 + 5.6 * 16 * Math.sin(t) ** 3, 92 - 5.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as Pt;
});

const star: Pt[] = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 40 : 96;
  return [100 + r * Math.cos(a), 108 + r * Math.sin(a)] as Pt;
});

const fish: Pt[] = [
  ...arc(88, 100, 72, 46, 0, -150).slice(0, -1),       // upper body, nose to tail joint
  [6, 52], [34, 100], [6, 148],                            // tail
  ...arc(88, 100, 72, 46, 150, 0).slice(1, -1),          // lower body back to the nose
];

const house: Pt[] = [[30, 190], [30, 96], [100, 26], [134, 60], [134, 34], [156, 34], [156, 82], [170, 96], [170, 190],
  [116, 190], [116, 136], [84, 136], [84, 190]];

const cat: Pt[] = [
  [39, 80], [34, 18], [76, 50], [124, 50], [166, 18], [161, 80],
  ...arc(100, 117, 70, 70, -30, 210, 40).slice(1, -1),
];

// fox: pointed ears, wide cheeks, pointed chin
const fox: Pt[] = [[15, 100], [28, 14], [72, 60], [128, 60], [172, 14], [185, 100], [160, 138], [112, 186], [100, 192], [88, 186], [40, 138]];

// bear: round head with two round ears
const bear: Pt[] = [
  ...arc(48, 58, 28, 28, 150, 330, 16), [100, 50],
  ...arc(152, 58, 28, 28, 210, 390, 16),
  ...arc(100, 118, 68, 68, -30, 210, 40).slice(1, -1),
];

// apple: round body with a dip at the top and a short stem
const appleBody: Pt[] = Array.from({ length: 80 }, (_, i) => {
  const a = -Math.PI / 2 + 0.12 + (i / 79) * (2 * Math.PI - 0.24);
  const dip = 1 - 0.2 * Math.exp(-((((a + Math.PI / 2 + Math.PI) % (2 * Math.PI) - Math.PI) / 0.45) ** 2));
  return [100 + 80 * dip * Math.cos(a), 122 + 70 * dip * Math.sin(a) * (Math.sin(a) > 0 ? 1.05 : 1)] as Pt;
});
const apple: Pt[] = [...appleBody, [97, 62], [90, 18], [102, 16], [107, 62]];

// leaf: pointed lens on a diagonal, with a stem
const leaf: Pt[] = (() => {
  const A: Pt = [44, 156], B: Pt = [172, 28], nx = 0.707, ny = 0.707, out: Pt[] = [];
  for (let i = 0; i <= 30; i++) { const u = i / 30, w = 50 * Math.sin(Math.PI * u) ** 0.85; out.push([A[0] + (B[0] - A[0]) * u - nx * w, A[1] + (B[1] - A[1]) * u - ny * w]); }
  for (let i = 29; i >= 1; i--) { const u = i / 30, w = 50 * Math.sin(Math.PI * u) ** 0.85; out.push([A[0] + (B[0] - A[0]) * u + nx * w, A[1] + (B[1] - A[1]) * u + ny * w]); }
  return [...out, [40, 164], [18, 190], [12, 184], [36, 160]];
})();

export const SHAPES: Shape[] = [
  { id: 'heart', name: 'heart', color: '#FF3B5C', pts: heart, group: 'round' },
  { id: 'star', name: 'star', color: '#FFD23F', pts: star },
  { id: 'fish', name: 'fish', color: '#2EC4FF', pts: fish },
  { id: 'house', name: 'house', color: '#FF8A3D', pts: house },
  { id: 'cat', name: 'cat', color: '#3DDC84', pts: cat, group: 'head' },
  { id: 'fox', name: 'fox', color: '#FF8A3D', pts: fox, group: 'head' },
  { id: 'bear', name: 'bear', color: '#C8A27A', pts: bear, group: 'head' },
  { id: 'apple', name: 'apple', color: '#FF3B5C', pts: apple, group: 'round' },
  { id: 'leaf', name: 'leaf', color: '#3DDC84', pts: leaf, group: 'round' },
];
export const shapeById = (id: string) => { const s = SHAPES.find((x) => x.id === id); if (!s) throw new Error(`unknown shape ${id}`); return s; };
