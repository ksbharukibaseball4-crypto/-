import { continueRender, delayRender, staticFile } from 'remotion';
const FACES: [string, string][] = [['Inter-Medium', '500'], ['Inter-SemiBold', '600'], ['Inter-Bold', '700'], ['Inter-ExtraBold', '800'], ['Inter-Black', '900']];
let started = false;
export function loadFonts() {
  if (started) return; started = true;
  const h = delayRender('fonts');
  Promise.all(FACES.map(([file, w]) => new FontFace('Inter', `url(${staticFile(`fonts/${file}.otf`)})`, { weight: w }).load().then((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f))))
    .then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
}
