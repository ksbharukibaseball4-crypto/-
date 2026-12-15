import React from 'react';
import { Composition } from 'remotion';
import { AfricaMap, DUR, FPS } from './Map';
export const Root: React.FC = () => <Composition id="Map" component={AfricaMap} durationInFrames={DUR} fps={FPS} width={1080} height={1920} />;
