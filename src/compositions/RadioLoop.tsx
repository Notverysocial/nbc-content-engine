import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  Img,
  interpolate,
} from 'remotion';
import { z } from 'zod';
import { NBC } from '../style/palette';

/**
 * RadioLoop - 30-second seamless ambient background loop
 * Features parallax pan, subtle color pulse, and vignette effect
 * Perfect for radio streams and ambient content
 */

const radioLoopPropsSchema = z.object({
  backgroundUrl: z.string(),
});

type RadioLoopProps = z.infer<typeof radioLoopPropsSchema>;

/**
 * Parallax pan effect - slow horizontal scroll over 30 seconds
 */
const getParallaxTransform = (frame: number, fps: number, duration: number) => {
  const totalFrames = duration * fps;
  const progress = (frame % totalFrames) / totalFrames;
  const translateX = progress * -10;

  return {
    transform: `translateX(${translateX}%)`,
  };
};

/**
 * Color pulse overlay - subtle opacity oscillation
 */
const getColorPulseOpacity = (frame: number, fps: number) => {
  const cycles = frame / (30 * fps) * 2;
  const sine = Math.sin(cycles * Math.PI);
  return 0.1 + sine * 0.05;
};

/**
 * Vignette effect - radial gradient overlay
 */
const VignetteOverlay: React.FC = () => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: `radial-gradient(
          ellipse at center,
          transparent 0%,
          transparent 50%,
          rgba(0, 0, 0, 0.6) 100%
        )`,
        pointerEvents: 'none',
      }}
    />
  );
};

export const RadioLoop: React.FC<RadioLoopProps> = ({ backgroundUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const parallaxTransform = getParallaxTransform(frame, fps, 30);
  const colorPulseOpacity = getColorPulseOpacity(frame, fps);

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
      {/* Main background with parallax effect */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <Img
          src={backgroundUrl}
          style={{
            width: '110%',
            height: '100%',
            objectFit: 'cover',
            ...parallaxTransform,
          }}
        />
      </div>

      {/* Color pulse overlay */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: `linear-gradient(
            135deg,
            ${NBC.MAGENTA} 0%,
            ${NBC.CYAN} 100%
          )`,
          opacity: colorPulseOpacity,
          pointerEvents: 'none',
          mixBlendMode: 'multiply',
        }}
      />

      {/* Vignette effect */}
      <VignetteOverlay />
    </AbsoluteFill>
  );
};
