import React from 'react';
import { Composition } from 'remotion';
import { Race } from './formats/race/Race';
import { defaultRaceParams } from './formats/race/params';
import { FPS } from './formats/race/simulate';
import { Galton } from './formats/galton/Galton';
import { DUR as GALTON_DUR } from './formats/galton/board';
import { Tauto } from './formats/tauto/Tauto';
import { Three } from './formats/three/Three';
import { Metro } from './formats/metro/Metro';
import { Jar } from './formats/jar/Jar';
import { Sand } from './formats/sand/Sand';
import { Corners } from './formats/corners/Corners';
import { Frost } from './formats/frost/Frost';
import { Paths } from './formats/paths/Paths';
import { PGalton, DUR as PGALTON_DUR } from './formats/pgalton/PGalton';
import { SameDrop, DUR as SAMEDROP_DUR } from './formats/samedrop/SameDrop';
import { Drum, DUR as DRUM_DUR } from './formats/drum/Drum';
import { Lotto, DUR as LOTTO_DUR } from './formats/lotto/Lotto';
import { Primes, DUR as PRIMES_DUR } from './formats/primes/Primes';
import { Pachi, DUR as PACHI_DUR } from './formats/pachi/Pachi';
import { Croon, DUR as CROON_DUR } from './formats/croon/Croon';
import { Times, DUR as TIMES_DUR } from './formats/times/Times';
import { Golden, DUR as GOLDEN_DUR } from './formats/golden/Golden';
import { PWave, DUR as PWAVE_DUR } from './formats/pwave/PWave';
import { Silk, DUR as SILK_DUR } from './formats/silk/Silk';
import { Heaven, DUR as HEAVEN_DUR } from './formats/heaven/Heaven';
import { Uma, DUR as UMA_DUR } from './formats/uma/Uma';
import { DUR as PATHS_DUR } from './formats/paths/walk';
import { DUR as FROST_DUR } from './formats/frost/timing';
import { DUR as CORNERS_DUR } from './formats/corners/game';
import { DUR as SAND_DUR } from './formats/sand/params';
import { DUR as JAR_DUR } from './formats/jar/params';
import { DUR as METRO_DUR } from './formats/metro/sim';
import { DUR as THREE_DUR } from './formats/three/orbit';
import { DUR as TAUTO_DUR } from './formats/tauto/curve';
import { Venus } from './formats/venus/Venus';
import { DUR as VENUS_DUR } from './formats/venus/orbit';
import { Chaos } from './formats/chaos/Chaos';
import { DUR as CHAOS_DUR } from './formats/chaos/sim';
import { Pendulum } from './formats/pendulum/Pendulum';
import { DUR as PEND_DUR } from './formats/pendulum/wave';
import { Quiz } from './formats/quiz/Quiz';
import { TOTAL as QUIZ_TOTAL } from './formats/quiz/timeline';
import { Guess } from './formats/guess/Guess';
import { defaultGuessParams } from './formats/guess/params';
import { SHAPES } from './formats/guess/shapes';

const RACE_SEED = 625;   // first escape at 22.62 s (blue) (from `npm run find-seed`)
const GUESS_SEED = 7, GUESS_ANSWER = 'cat';   // run `npm run audio` after changing these
export const Root: React.FC = () => (<>
  <Composition id="Galton" component={Galton} durationInFrames={GALTON_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/galton.wav' }} />
  <Composition id="Drum" component={Drum} durationInFrames={DRUM_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/drum.wav' }} />
  <Composition id="Lotto" component={Lotto} durationInFrames={LOTTO_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/lotto.wav' }} />
  <Composition id="Primes" component={Primes} durationInFrames={PRIMES_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/primes.wav' }} />
  <Composition id="Pachi" component={Pachi} durationInFrames={PACHI_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/pachi.wav' }} />
  <Composition id="Croon" component={Croon} durationInFrames={CROON_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/croon.wav' }} />
  <Composition id="Times" component={Times} durationInFrames={TIMES_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/times.wav' }} />
  <Composition id="Golden" component={Golden} durationInFrames={GOLDEN_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/golden.wav' }} />
  <Composition id="PWave" component={PWave} durationInFrames={PWAVE_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/pwave.wav' }} />
  <Composition id="Silk" component={Silk} durationInFrames={SILK_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/silk.wav' }} />
  <Composition id="Heaven" component={Heaven} durationInFrames={HEAVEN_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/heaven.wav' }} />
  <Composition id="Uma" component={Uma} durationInFrames={UMA_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/uma.wav' }} />
  <Composition id="SameDrop" component={SameDrop} durationInFrames={SAMEDROP_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/samedrop.wav' }} />
  <Composition id="PGalton" component={PGalton} durationInFrames={PGALTON_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/pgalton.wav' }} />
  <Composition id="Paths" component={Paths} durationInFrames={PATHS_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/paths.wav' }} />
  <Composition id="Frost" component={Frost} durationInFrames={FROST_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/frost.wav' }} />
  <Composition id="Corners" component={Corners} durationInFrames={CORNERS_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/corners.wav' }} />
  <Composition id="Sand" component={Sand} durationInFrames={SAND_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/sand.wav' }} />
  <Composition id="Jar" component={Jar} durationInFrames={JAR_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/jar.wav' }} />
  <Composition id="Metro" component={Metro} durationInFrames={METRO_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/metro.wav' }} />
  <Composition id="Three" component={Three} durationInFrames={THREE_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/three.wav' }} />
  <Composition id="Tauto" component={Tauto} durationInFrames={TAUTO_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/tauto.wav' }} />
  <Composition id="Venus" component={Venus} durationInFrames={VENUS_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/venus.wav' }} />
  <Composition id="Chaos" component={Chaos} durationInFrames={CHAOS_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/chaos.wav' }} />
  <Composition id="Pendulum" component={Pendulum} durationInFrames={PEND_DUR * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/pendulum.wav' }} />
  <Composition id="Quiz" component={Quiz} durationInFrames={QUIZ_TOTAL * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ audio: 'audio/quiz.wav' }} />
  <Composition id="Race" component={Race} durationInFrames={30 * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ params: defaultRaceParams(RACE_SEED, 30), audio: `audio/race_${RACE_SEED}.wav` }} />
  <Composition id="Guess" component={Guess} durationInFrames={30 * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ params: defaultGuessParams(GUESS_SEED, 30, GUESS_ANSWER), audio: `audio/guess_${GUESS_SEED}_${GUESS_ANSWER}.wav` }} />
  {/* one composition per shape, for checking the 5 prototype shapes */}
  {SHAPES.map((s) => <Composition key={s.id} id={`Guess-${s.id}`} component={Guess} durationInFrames={30 * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ params: defaultGuessParams(GUESS_SEED, 30, s.id) }} />)}
</>);
