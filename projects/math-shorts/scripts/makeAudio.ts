// Writes the sound track for a video as one WAV in public/audio/ (used by <Audio> in the composition).
// usage: npx tsx scripts/makeAudio.ts race <seed> | guess <seed> [answer] | quiz
import { writeFileSync } from 'node:fs';
import { render, wavBytes } from '../src/audio/synth';
import { inScale } from '../src/audio/music';
import { defaultRaceParams } from '../src/formats/race/params';
import { simulate } from '../src/formats/race/simulate';
import { raceKey, raceNotes } from '../src/formats/race/sound';
import { defaultGuessParams } from '../src/formats/guess/params';
import { guessKey, guessNotes } from '../src/formats/guess/sound';
import { DRUM_KEY, drumNotes } from '../src/formats/drum/sound';
import { LOTTO_KEY, lottoNotes } from '../src/formats/lotto/sound';
import { PRIMES_KEY, primesNotes } from '../src/formats/primes/sound';
import { PACHI_KEY, pachiNotes } from '../src/formats/pachi/sound';
import { CROON_KEY, croonNotes } from '../src/formats/croon/sound';
import { TIMES_KEY, timesNotes } from '../src/formats/times/sound';
import { GOLDEN_KEY, goldenNotes } from '../src/formats/golden/sound';
import { PWAVE_KEY, pwaveNotes } from '../src/formats/pwave/sound';
import { SILK_KEY, silkNotes } from '../src/formats/silk/sound';
import { UMA_KEY, umaNotes } from '../src/formats/uma/sound';
import { FOREST_KEY, forestNotes } from '../src/formats/forest/sound';
import { WALK_KEY, grassNotes, lookupNotes, towerNotes } from '../src/formats/forest/walksSound';
import { SAMEDROP_KEY, samedropNotes } from '../src/formats/samedrop/sound';
import { PGALTON_KEY, pgaltonNotes } from '../src/formats/pgalton/sound';
import { PATHS_KEY, pathsNotes } from '../src/formats/paths/sound';
import { DUR as PATHS_DUR } from '../src/formats/paths/walk';
import { FROST_KEY, frostNotes } from '../src/formats/frost/sound';
import { DUR as FROST_DUR } from '../src/formats/frost/timing';
import { CORNERS_KEY, cornersNotes } from '../src/formats/corners/sound';
import { DUR as CORNERS_DUR } from '../src/formats/corners/game';
import { SAND_KEY, sandNotes } from '../src/formats/sand/sound';
import { DUR as SAND_DUR } from '../src/formats/sand/params';
import { JAR_KEY, jarNotes } from '../src/formats/jar/sound';
import { DUR as JAR_DUR } from '../src/formats/jar/params';
import { METRO_KEY, metroNotes } from '../src/formats/metro/sound';
import { DUR as METRO_DUR } from '../src/formats/metro/sim';
import { THREE_KEY, threeNotes } from '../src/formats/three/sound';
import { DUR as THREE_DUR } from '../src/formats/three/orbit';
import { GALTON_KEY, galtonNotes } from '../src/formats/galton/sound';
import { DUR as GALTON_DUR } from '../src/formats/galton/board';
import { TAUTO_KEY, tautoNotes } from '../src/formats/tauto/sound';
import { DUR as TAUTO_DUR } from '../src/formats/tauto/curve';
import { VENUS_KEY, venusNotes } from '../src/formats/venus/sound';
import { DUR as VENUS_DUR } from '../src/formats/venus/orbit';
import { CHAOS_KEY, chaosNotes } from '../src/formats/chaos/sound';
import { DUR as CHAOS_DUR } from '../src/formats/chaos/sim';
import { PEND_KEY, pendulumNotes } from '../src/formats/pendulum/sound';
import { DUR as PEND_DUR } from '../src/formats/pendulum/wave';
import { QUIZ_KEY, quizNotes } from '../src/formats/quiz/sound';
import { TOTAL as QUIZ_TOTAL } from '../src/formats/quiz/timeline';

const [fmt, seedS, answer] = process.argv.slice(2);
const seed = Number(seedS);
let notes, key, file, dur;
if (fmt === 'galton') {
  notes = galtonNotes(); key = GALTON_KEY; file = 'galton.wav'; dur = GALTON_DUR;
} else if (fmt === 'silk') {
  notes = silkNotes(); key = SILK_KEY; file = 'silk.wav'; dur = 20;
} else if (fmt === 'grass' || fmt === 'lookup' || fmt === 'tower') {
  notes = fmt === 'grass' ? grassNotes() : fmt === 'lookup' ? lookupNotes() : towerNotes(); key = WALK_KEY; file = `${fmt}.wav`; dur = 21;
} else if (fmt === 'forest') {
  notes = forestNotes(); key = FOREST_KEY; file = 'forest.wav'; dur = 21;
} else if (fmt === 'uma') {
  notes = umaNotes(); key = UMA_KEY; file = 'uma.wav'; dur = 20;
} else if (fmt === 'heaven') {
  notes = silkNotes(); key = SILK_KEY; file = 'heaven.wav'; dur = 20;
} else if (fmt === 'pwave') {
  notes = pwaveNotes(); key = PWAVE_KEY; file = 'pwave.wav'; dur = 20;
} else if (fmt === 'golden') {
  notes = goldenNotes(); key = GOLDEN_KEY; file = 'golden.wav'; dur = 20;
} else if (fmt === 'times') {
  notes = timesNotes(); key = TIMES_KEY; file = 'times.wav'; dur = 20;
} else if (fmt === 'croon') {
  notes = croonNotes(); key = CROON_KEY; file = 'croon.wav'; dur = 20;
} else if (fmt === 'pachi') {
  notes = pachiNotes(); key = PACHI_KEY; file = 'pachi.wav'; dur = 20;
} else if (fmt === 'primes') {
  notes = primesNotes(); key = PRIMES_KEY; file = 'primes.wav'; dur = 20;
} else if (fmt === 'lotto') {
  notes = lottoNotes(); key = LOTTO_KEY; file = 'lotto.wav'; dur = 20;
} else if (fmt === 'drum') {
  notes = drumNotes(); key = DRUM_KEY; file = 'drum.wav'; dur = 20;
} else if (fmt === 'samedrop') {
  notes = samedropNotes(); key = SAMEDROP_KEY; file = 'samedrop.wav'; dur = 20;
} else if (fmt === 'pgalton') {
  notes = pgaltonNotes(17); key = PGALTON_KEY; file = 'pgalton.wav'; dur = 20;
} else if (fmt === 'paths') {
  notes = pathsNotes(); key = PATHS_KEY; file = 'paths.wav'; dur = PATHS_DUR;
} else if (fmt === 'frost') {
  notes = frostNotes(); key = FROST_KEY; file = 'frost.wav'; dur = FROST_DUR;
} else if (fmt === 'corners') {
  notes = cornersNotes(); key = CORNERS_KEY; file = 'corners.wav'; dur = CORNERS_DUR;
} else if (fmt === 'sand') {
  notes = sandNotes(); key = SAND_KEY; file = 'sand.wav'; dur = SAND_DUR;
} else if (fmt === 'jar') {
  notes = jarNotes(); key = JAR_KEY; file = 'jar.wav'; dur = JAR_DUR;
} else if (fmt === 'metro') {
  notes = metroNotes(); key = METRO_KEY; file = 'metro.wav'; dur = METRO_DUR;
} else if (fmt === 'three') {
  notes = threeNotes(); key = THREE_KEY; file = 'three.wav'; dur = THREE_DUR;
} else if (fmt === 'tauto') {
  notes = tautoNotes(); key = TAUTO_KEY; file = 'tauto.wav'; dur = TAUTO_DUR;
} else if (fmt === 'venus') {
  notes = venusNotes(); key = VENUS_KEY; file = 'venus.wav'; dur = VENUS_DUR;
} else if (fmt === 'chaos') {
  notes = chaosNotes(); key = CHAOS_KEY; file = 'chaos.wav'; dur = CHAOS_DUR;
} else if (fmt === 'pendulum') {
  notes = pendulumNotes(); key = PEND_KEY; file = 'pendulum.wav'; dur = PEND_DUR;
} else if (fmt === 'quiz') {
  notes = quizNotes(); key = QUIZ_KEY; file = 'quiz.wav'; dur = QUIZ_TOTAL;
} else if (fmt === 'race') {
  const p = defaultRaceParams(seed, 30); notes = raceNotes(p, simulate(p)); key = raceKey(p); file = `race_${seed}.wav`; dur = p.duration;
} else {
  const p = defaultGuessParams(seed, 30, answer); notes = guessNotes(p); key = guessKey(p); file = `guess_${seed}_${p.answer}.wav`; dur = p.duration;
}
const off = notes.filter((n) => !inScale(key, n.f));
const { L, R } = render(notes, dur, fmt === 'pendulum' || fmt === 'chaos' || fmt === 'tauto' || fmt === 'galton' || fmt === 'three' || fmt === 'metro' || fmt === 'jar' || fmt === 'sand' || fmt === 'corners' || fmt === 'frost' || fmt === 'paths' || fmt === 'pgalton' || fmt === 'samedrop' || fmt === 'drum' || fmt === 'lotto' || fmt === 'primes' || fmt === 'pachi' || fmt === 'croon' || fmt === 'times' || fmt === 'golden' || fmt === 'pwave' || fmt === 'silk' || fmt === 'heaven' || fmt === 'uma' || fmt === 'forest' || fmt === 'grass' || fmt === 'lookup' || fmt === 'tower' ? { maxVoices: 20 } : {});
writeFileSync(`public/audio/${file}`, wavBytes(L, R));
console.log(`${file}: key ${key}, ${notes.length} notes, ${off.length} off-scale`);
