// One major-pentatonic scale per video, so any notes that overlap stay consonant.
export const KEYS: Record<string, number> = { C: 0, D: 2, Eb: 3, F: 5, G: 7 };
export const KEY_NAMES = Object.keys(KEYS);
const PENTA = [0, 2, 4, 7, 9];
/** Frequency of pentatonic degree d (0 = tonic of octave `oct`; degrees can be negative or > 4). */
export const pentaFreq = (key: string, oct: number, d: number) => {
  const o = Math.floor(d / 5), i = ((d % 5) + 5) % 5;
  const midi = 12 * (oct + 1) + KEYS[key] + 12 * o + PENTA[i];
  return 440 * Math.pow(2, (midi - 69) / 12);
};
/** True if f lies on the key's pentatonic scale (used by the audio check). */
export const inScale = (key: string, f: number) => {
  const midi = Math.round(69 + 12 * Math.log2(f / 440));
  return PENTA.includes((((midi - KEYS[key]) % 12) + 12) % 12);
};
