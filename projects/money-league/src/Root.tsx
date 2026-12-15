import React from 'react';
import { Composition } from 'remotion';
import { Race, DUR, FPS } from './Race';
export const Root: React.FC = () => <Composition id="Race" component={Race} durationInFrames={DUR} fps={FPS} width={1080} height={1920} />;
