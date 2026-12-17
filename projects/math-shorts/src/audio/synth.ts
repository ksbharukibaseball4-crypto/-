// Small offline synth: bell / marimba / pluck / pop voices, one-pole low-pass and a light
// Freeverb-style reverb. Everything is sample-exact and deterministic.
export const SR = 48000;
export type Inst = 'bell' | 'marimba' | 'pluck' | 'pop' | 'chime';
export type Note = { t: number; f: number; vel: number; pan: number; inst: Inst; dur?: number };

type Partial = [ratio: number, amp: number, decay: number];
// Bells use slightly inharmonic partials; decays are in seconds (time to fall by 1/e).
const VOICES: Record<Inst, { partials: Partial[]; attack: number; len: number }> = {
  bell:    { partials: [[1, 1, 0.9], [2.0, 0.28, 0.5], [2.76, 0.16, 0.32], [5.4, 0.05, 0.14]], attack: 0.004, len: 3.2 },
  chime:   { partials: [[1, 1, 1.3], [2.0, 0.2, 0.8], [3.01, 0.08, 0.5], [4.17, 0.04, 0.3]], attack: 0.005, len: 4.5 },
  marimba: { partials: [[1, 1, 0.42], [3.99, 0.22, 0.09], [9.9, 0.04, 0.03]], attack: 0.003, len: 1.6 },
  pluck:   { partials: [[1, 1, 0.38], [2, 0.3, 0.18], [3, 0.1, 0.1]], attack: 0.003, len: 1.4 },
  pop:     { partials: [[1, 1, 0.05], [1.5, 0.3, 0.03]], attack: 0.002, len: 0.25 },
};

export const MAX_VOICES = 8;

/** Render notes to a stereo float buffer of `seconds` length. */
export const render = (notesIn: Note[], seconds: number, opts: { wet?: number; fadeOut?: number; maxVoices?: number } = {}) => {
  const n = Math.round(seconds * SR);
  const L = new Float32Array(n), R = new Float32Array(n);
  const notes = [...notesIn].sort((a, b) => a.t - b.t);
  // voice limit: when a 9th voice starts, the oldest still-ringing voice is faded out over 30 ms
  const kill: number[] = notes.map(() => Infinity);
  const active: number[] = [];
  notes.forEach((nt, i) => {
    for (let j = active.length - 1; j >= 0; j--) { const a = notes[active[j]]; if (a.t + (a.dur ?? VOICES[a.inst].len) <= nt.t || kill[active[j]] <= nt.t) active.splice(j, 1); }
    if (active.length >= (opts.maxVoices ?? MAX_VOICES)) { kill[active[0]] = nt.t; active.shift(); }
    active.push(i);
  });
  notes.forEach((nt, i) => {
    const v = VOICES[nt.inst];
    const len = Math.min(nt.dur ?? v.len, kill[i] - nt.t + 0.03);
    const s0 = Math.round(nt.t * SR), s1 = Math.min(n, s0 + Math.round(len * SR));
    const gl = Math.cos((nt.pan + 1) * Math.PI / 4), gr = Math.sin((nt.pan + 1) * Math.PI / 4); // equal-power pan
    const killS = kill[i] === Infinity ? Infinity : Math.round((kill[i] - nt.t) * SR);
    for (const [ratio, amp, decay] of v.partials) {
      const f = nt.f * ratio; if (f > 9000) continue;
      const w = 2 * Math.PI * f / SR, k = Math.exp(-1 / (decay * SR));
      let env = 1;
      for (let s = s0, j = 0; s < s1; s++, j++) {
        let a = env * amp * nt.vel;
        if (j < v.attack * SR) a *= j / (v.attack * SR);
        if (j > killS) a *= Math.max(0, 1 - (j - killS) / (0.03 * SR));
        // pop: quick downward pitch bend
        const ph = nt.inst === 'pop' ? w * j * (1 - 0.25 * Math.min(1, j / (0.05 * SR))) : w * j;
        const x = a * Math.sin(ph);
        L[s] += x * gl; R[s] += x * gr; env *= k;
      }
    }
  });
  // gentle low-pass (one-pole, ~6.5 kHz) to keep highs soft
  const lp = (x: Float32Array) => { const a = Math.exp(-2 * Math.PI * 6500 / SR); let y = 0; for (let i = 0; i < x.length; i++) { y = (1 - a) * x[i] + a * y; x[i] = y; } };
  lp(L); lp(R);
  // light reverb
  const wet = opts.wet ?? 0.2;
  const rl = reverb(L, 0), rr = reverb(R, 23);
  for (let i = 0; i < n; i++) { L[i] = L[i] * (1 - wet) + rl[i] * wet; R[i] = R[i] * (1 - wet) + rr[i] * wet; }
  // fade the last part so a looped play does not click
  const fo = Math.round((opts.fadeOut ?? 0.5) * SR);
  for (let i = 0; i < fo; i++) { const g = Math.pow(1 - i / fo, 2); L[n - fo + i] *= g; R[n - fo + i] *= g; }
  // normalise peak to -3 dBFS (final loudness is set later with ffmpeg loudnorm)
  let pk = 1e-9; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.708 / pk; for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; }
  return { L, R };
};

const reverb = (x: Float32Array, spread: number) => {
  const sc = SR / 44100, out = new Float32Array(x.length);
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * sc)), i: 0, z: 0 }));
  const aps = [556, 441, 341].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * sc)), i: 0 }));
  const fb = 0.86, damp = 0.3;
  for (let n = 0; n < x.length; n++) {
    let s = 0; const inp = x[n] * 0.15;
    for (const c of combs) { const y = c.buf[c.i]; c.z = y * (1 - damp) + c.z * damp; c.buf[c.i] = inp + c.z * fb; c.i = (c.i + 1) % c.buf.length; s += y; }
    for (const a of aps) { const b = a.buf[a.i]; const y = -s + b; a.buf[a.i] = s + b * 0.5; a.i = (a.i + 1) % a.buf.length; s = y; }
    out[n] = s;
  }
  return out;
};

/** 16-bit PCM stereo WAV bytes. */
export const wavBytes = (L: Float32Array, R: Float32Array) => {
  const n = L.length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
    v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
  }
  return new Uint8Array(buf);
};
