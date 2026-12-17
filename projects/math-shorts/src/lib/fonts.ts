import { continueRender, delayRender, staticFile } from 'remotion';
let started = false;
export const loadFonts = () => {
  if (started) return; started = true;
  const h = delayRender('fonts');
  const F: [string, string][] = [['Inter-Black.otf', '900'], ['Inter-Bold.otf', '700']];
  const all: [string, string, string][] = [...F.map(([f, w]) => ['Inter', f, w] as [string, string, string]),
    ['Cinzel', 'cinzel-latin-400-normal.woff2', '400'], ['Cinzel', 'cinzel-latin-600-normal.woff2', '600']];
  Promise.all(all.map(([fam, file, w]) => new FontFace(fam, `url(${staticFile('fonts/' + file)})`, { weight: w }).load()
    .then((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f))))
    .then(() => continueRender(h)).catch(() => continueRender(h));
};
export const FONT = 'Inter';
export const SERIF = 'Cinzel';
