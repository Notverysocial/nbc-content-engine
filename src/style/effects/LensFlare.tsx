import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { NBC } from '../palette';

interface LensFlareProps {
  x: number; // 0-1 (normalized position)
  y: number; // 0-1 (normalized position)
  color?: string;
  size?: number;
  pulseSpeed?: number;
}

export const LensFlare: React.FC<LensFlareProps> = ({
  x,
  y,
  color = NBC.CYAN,
  size = 200,
  pulseSpeed = 1,
}) => {
  const frame = useCurrentFrame();

  // Pulse animation: oscillate size
  const pulse = Math.sin(frame * pulseSpeed * 0.1) * 0.3 + 0.7;
  const pulseSize = size * pulse;

  // Position in pixels (assuming 1920x1080)
  const posX = x * 1920;
  const posY = y * 1080;

  // Secondary flare offset
  const secondaryOffsetX = 30;
  const secondaryOffsetY = 30;
  const secondarySize = pulseSize * 0.4;

  // Extract RGB from color hex or use directly
  const getRgbFromColor = (colorStr: string): string => {
    if (colorStr.startsWith('rgb')) return colorStr;
    // Handle hex colors
    const hex = colorStr.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `rgb(${r}, ${g}, ${b})`;
  };

  const rgbColor = getRgbFromColor(color);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      >
        <defs>
          {/* Main lens flare gradient */}
          <radialGradient id="mainFlare" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={rgbColor}
              stopOpacity="0.8"
            />
            <stop
              offset="30%"
              stopColor={rgbColor}
              stopOpacity="0.3"
            />
            <stop
              offset="100%"
              stopColor={rgbColor}
              stopOpacity="0"
            />
          </radialGradient>

          {/* Secondary flare gradient */}
          <radialGradient id="secondaryFlare" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={rgbColor}
              stopOpacity="0.6"
            />
            <stop
              offset="50%"
              stopColor={rgbColor}
              stopOpacity="0.2"
            />
            <stop
              offset="100%"
              stopColor={rgbColor}
              stopOpacity="0"
            />
          </radialGradient>
        </defs>

        {/* Main flare */}
        <circle
          cx={posX}
          cy={posY}
          r={pulseSize / 2}
          fill="url(#mainFlare)"
        />

        {/* Secondary flare artifact */}
        <circle
          cx={posX + secondaryOffsetX}
          cy={posY + secondaryOffsetY}
          r={secondarySize / 2}
          fill="url(#secondaryFlare)"
        />

        {/* Hard light ring for extra pop */}
        <circle
          cx={posX}
          cy={posY}
          r={pulseSize / 2}
          fill="none"
          stroke={rgbColor}
          strokeWidth={2}
          opacity={0.3 * pulse}
        />
      </svg>
    </AbsoluteFill>
  );
};
