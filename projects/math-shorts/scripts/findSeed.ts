// Scan seeds and list the ones whose first escape lands in the target window, ranked by near misses.
import { defaultRaceParams } from '../src/formats/race/params';
import { simulate } from '../src/formats/race/simulate';
const [from = '1', count = '400', lo = '20', hi = '26'] = process.argv.slice(2);
const hits: { seed: number; t: number; winner: number; near: number }[] = [];
const hist: Record<string, number> = {};
for (let s = Number(from); s < Number(from) + Number(count); s++) {
  const r = simulate(defaultRaceParams(s));
  const b = r.escapeT < 0 ? 'none' : String(Math.floor(r.escapeT / 2) * 2);
  hist[b] = (hist[b] || 0) + 1;
  if (r.escapeT >= Number(lo) && r.escapeT <= Number(hi)) hits.push({ seed: s, t: +r.escapeT.toFixed(2), winner: r.winner, near: r.nearMisses });
}
console.log('first-escape histogram (2 s bins):', hist);
hits.sort((a, b) => b.near - a.near);
console.log(`${hits.length} seeds in [${lo}, ${hi}] s`); console.table(hits.slice(0, 10));
