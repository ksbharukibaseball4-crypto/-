// Same seed twice -> identical simulation (frames + events), compared by hash.
import { createHash } from 'crypto';
import { defaultRaceParams } from '../src/formats/race/params';
import { simulate } from '../src/formats/race/simulate';
const seed = Number(process.argv[2] ?? 534);
const h = () => createHash('sha256').update(JSON.stringify(simulate(defaultRaceParams(seed)))).digest('hex');
const a = h(), b = h();
console.log(seed, a.slice(0, 16), b.slice(0, 16), a === b ? 'IDENTICAL' : 'DIFFERENT');
