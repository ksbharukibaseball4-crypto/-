import React from 'react';
import { Composition } from 'remotion';
import { Race } from './formats/race/Race';
import { defaultRaceParams } from './formats/race/params';
import { FPS } from './formats/race/simulate';
import { Guess } from './formats/guess/Guess';
import { defaultGuessParams } from './formats/guess/params';
import { SHAPES } from './formats/guess/shapes';

const RACE_SEED = 625;   // first escape at 22.62 s (blue) (from `npm run find-seed`)
const GUESS_SEED = 7, GUESS_ANSWER = 'cat';   // run `npm run audio` after changing these
export const Root: React.FC = () => (<>
  <Composition id="Race" component={Race} durationInFrames={30 * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ params: defaultRaceParams(RACE_SEED, 30), audio: `audio/race_${RACE_SEED}.wav` }} />
  <Composition id="Guess" component={Guess} durationInFrames={30 * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ params: defaultGuessParams(GUESS_SEED, 30, GUESS_ANSWER), audio: `audio/guess_${GUESS_SEED}_${GUESS_ANSWER}.wav` }} />
  {/* one composition per shape, for checking the 5 prototype shapes */}
  {SHAPES.map((s) => <Composition key={s.id} id={`Guess-${s.id}`} component={Guess} durationInFrames={30 * FPS} fps={FPS} width={1080} height={1920}
    defaultProps={{ params: defaultGuessParams(GUESS_SEED, 30, s.id) }} />)}
</>);
