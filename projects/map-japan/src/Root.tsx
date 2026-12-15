import React from 'react';
import { Composition } from 'remotion';
import { Japan, DUR, FPS } from './Japan';
export const Root: React.FC = () => (<>
  <Composition id="Japan" component={Japan} durationInFrames={DUR} fps={FPS} width={1080} height={1920} defaultProps={{ lang: 'ja' as const }} />
  <Composition id="JapanEN" component={Japan} durationInFrames={DUR} fps={FPS} width={1080} height={1920} defaultProps={{ lang: 'en' as const }} />
</>);
