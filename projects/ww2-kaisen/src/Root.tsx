import React from 'react';
import { Composition } from 'remotion';
import { Opening, openingTotal } from './Opening';
export const Root: React.FC = () => <Composition id="Opening" component={Opening} durationInFrames={openingTotal} fps={30} width={1920} height={1080} />;
