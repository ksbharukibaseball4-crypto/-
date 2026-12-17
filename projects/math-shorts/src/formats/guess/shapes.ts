// Shape library: each shape is one closed outline in a 200x200 box (y down).
// Original simple silhouettes only (no existing characters, logos or brands).
export type Pt = [number, number];
export type Shape = { id: string; name: string; color: string; pts: Pt[] };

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

export const SHAPES: Shape[] = [
  { id: 'heart', name: 'heart', color: '#FF3B5C', pts: heart },
  { id: 'star', name: 'star', color: '#FFD23F', pts: star },
  { id: 'fish', name: 'fish', color: '#2EC4FF', pts: fish },
  { id: 'house', name: 'house', color: '#FF8A3D', pts: house },
  { id: 'cat', name: 'cat', color: '#3DDC84', pts: cat },
];
export const shapeById = (id: string) => { const s = SHAPES.find((x) => x.id === id); if (!s) throw new Error(`unknown shape ${id}`); return s; };
