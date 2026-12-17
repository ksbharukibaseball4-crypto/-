import { continueRender, delayRender, staticFile } from 'remotion';
let started = false;
export const loadFonts = () => {
  if (started) return; started = true;
  const h = delayRender('fonts');
  const F: [string, string][] = [['Inter-Black.otf', '900'], ['Inter-Bold.otf', '700']];
  Promise.all(F.map(([file, w]) => new FontFace('Inter', `url(${staticFile('fonts/' + file)})`, { weight: w }).load()
    .then((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f))))
    .then(() => continueRender(h)).catch(() => continueRender(h));
};
export const FONT = 'Inter';
