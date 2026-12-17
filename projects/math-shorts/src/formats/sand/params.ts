// Shared timing/geometry for the sand pile (data from scripts/sandSim.ts).
import raw from './heights.json';
export const DUR = 36, START = 1, FEED_END = 29, FPS = 60, SLOPE = 24, GUIDE_AT = 14;
export const PX = 15, FLOOR = 1200, HALF = 34, SRC_Y = 40;
const H = raw as number[];
/** pile height, smoothed over 1 s */
export const heightAt = (f: number) => {
  let s = 0, c = 0;
  for (let k = f - 30; k <= f + 30; k++) if (k >= 0 && k < H.length) { s += H[k]; c++; }
  return s / c;
};
