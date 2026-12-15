import React from 'react';
import { Composition } from 'remotion';
import { Empire, DUR, FPS } from './Empire';
export const Root: React.FC = () => <Composition id="Empire" component={Empire} durationInFrames={DUR} fps={FPS} width={1080} height={1920} />;
