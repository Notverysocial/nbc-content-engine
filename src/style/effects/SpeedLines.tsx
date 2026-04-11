import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { NBC } from '../palette';

interface SpeedLinesProps {
  intensity: number; // 0-1
  direction: 'radial' | 'horizontal' | 'vertical';
  color?: string;
}

// Seeded pseudo-random function for deterministic animation
const seededRandom = (seed: number): number => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

export const SpeedLines: React.FC<SpeedLinesProps> = ({
  intensity,
  direction,
  color = NBC.WHITE,
}) => {
  const frame = useCurrentFrame();
  const lineCount = Math.floor(20 + intensity * 10);

  // Generate deterministic line data
  const lines = Array.from({ length: lineCount }, (_, i) => ({
    id: i,
    angle: seededRandom(i * 0.7) * Math.PI * 2,
    length: 50 + seededRandom(i * 1.3) * 150,
    speed: 2 + seededRandom(i * 0.5) * 8,
  }));

  const centerX = 960; // Assuming 1920px width
  const centerY = 540; // Assuming 1080px height

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      >
        {direction === 'radial' && (
          <g opacity={intensity}>
            {lines.map((line) => {
              const distance = (frame * line.speed) % 500;
              const x1 = centerX + Math.cos(line.angle) * distance;
              const y1 = centerY + Math.sin(line.angle) * distance;
              const x2 = centerX + Math.cos(line.angle) * (distance + line.length);
              const y2 = centerY + Math.sin(line.angle) * (distance + line.length);

              // Fade out as lines move
              const lineFadeOpacity = Math.max(0, 1 - distance / 500);

              return (
                <line
                  key={line.id}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={color}
                  strokeWidth={1.5}
                  opacity={lineFadeOpacity}
                />
              );
            })}
          </g>
        )}

        {direction === 'horizontal' && (
          <g opacity={intensity}>
            {lines.map((line) => {
              const yPos = (line.id * 40 + frame * line.speed) % (1080 + 200) - 100;
              const xOffset = (frame * line.speed * 0.5) % 1920;

              return (
                <line
                  key={line.id}
                  x1={xOffset}
                  y1={yPos}
                  x2={xOffset + line.length}
                  y2={yPos}
                  stroke={color}
                  strokeWidth={1}
                  opacity={0.8}
                />
              );
            })}
          </g>
        )}

        {direction === 'vertical' && (
          <g opacity={intensity}>
            {lines.map((line) => {
              const xPos = (line.id * 40 + frame * line.speed) % (1920 + 200) - 100;
              const yOffset = (frame * line.speed * 0.5) % 1080;

              return (
                <line
                  key={line.id}
                  x1={xPos}
                  y1={yOffset}
                  x2={xPos}
                  y2={yOffset + line.length}
                  stroke={color}
                  strokeWidth={1}
                  opacity={0.8}
                />
              );
            })}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
