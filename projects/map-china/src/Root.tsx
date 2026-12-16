import React from 'react';
import { Composition } from 'remotion';
import { China, DUR, FPS } from './China';
import { Sample } from './Sample';
export const Root: React.FC = () => (<>
  <Composition id="China" component={China} durationInFrames={DUR} fps={FPS} width={1080} height={1920} defaultProps={{ lang: 'ja' as const }} />
  <Composition id="ChinaEN" component={China} durationInFrames={DUR} fps={FPS} width={1080} height={1920} defaultProps={{ lang: 'en' as const }} />
  <Composition id="Sample" component={Sample} durationInFrames={30} fps={30} width={1080} height={1920} />
</>);
