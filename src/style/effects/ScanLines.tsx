import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

interface ScanLinesProps {
  opacity?: number; // default 0.08
  lineSpacing?: number; // default 4 (pixels)
  flickerSpeed?: number; // default 0 (no flicker)
}

export const ScanLines: React.FC<ScanLinesProps> = ({
  opacity = 0.08,
  lineSpacing = 4,
  flickerSpeed = 0,
}) => {
  const frame = useCurrentFrame();

  // Calculate flicker effect
  let finalOpacity = opacity;
  if (flickerSpeed > 0) {
    const flicker = Math.sin(frame * flickerSpeed * 0.02) * 0.5 + 0.5;
    finalOpacity = opacity * (0.7 + flicker * 0.3); // 0.7x to 1.0x opacity
  }

  // Create CSS gradient for scan lines
  const gradientSize = lineSpacing * 2;
  const backgroundImage = `linear-gradient(
    to bottom,
    transparent 0%,
    transparent 50%,
    rgba(0, 0, 0, ${opacity}) 50%,
    rgba(0, 0, 0, ${opacity}) 100%
  )`;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        backgroundImage,
        backgroundSize: `100% ${gradientSize}px`,
        backgroundPosition: `0 0`,
        backgroundRepeat: 'repeat',
        opacity: finalOpacity,
      }}
    />
  );
};
