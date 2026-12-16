import React from 'react';
import { Composition } from 'remotion';
import { USA, DUR, FPS } from './USA';
export const Root: React.FC = () => (<>
  <Composition id="USA" component={USA} durationInFrames={DUR} fps={FPS} width={1080} height={1920} defaultProps={{ lang: 'ja' as const }} />
  <Composition id="USAEN" component={USA} durationInFrames={DUR} fps={FPS} width={1080} height={1920} defaultProps={{ lang: 'en' as const }} />
</>);
