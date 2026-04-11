import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

interface RainParticlesProps {
  intensity: number; // 0-1
  windAngle?: number; // degrees (default 10)
  color?: string; // CSS color string
}

// Seeded pseudo-random for deterministic behavior
const seededRandom = (seed: number): number => {
  const x = Math.sin(seed * 12.9898 + Math.cos(seed * 78.233)) * 43758.5453;
  return x - Math.floor(x);
};

export const RainParticles: React.FC<RainParticlesProps> = ({
  intensity,
  windAngle = 10,
  color = 'rgba(180,200,255,0.4)',
}) => {
  const frame = useCurrentFrame();
  const dropCount = Math.floor(50 + intensity * 150);

  // Generate deterministic raindrops
  const drops = Array.from({ length: dropCount }, (_, i) => ({
    id: i,
    x: seededRandom(i * 2.1) * 1920,
    speed: 2 + seededRandom(i * 3.7) * 8,
    width: 1,
    height: 15 + seededRandom(i * 1.9) * 15,
    depth: seededRandom(i * 5.3), // 0-1 for parallax
    windDrift: seededRandom(i * 4.2) * 50 - 25, // -25 to 25
  }));

  const windRadians = (windAngle * Math.PI) / 180;
  const windX = Math.cos(windRadians);
  const windY = Math.sin(windRadians);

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
        {drops.map((drop) => {
          // Speed varies based on depth (closer = faster in parallax)
          const depthSpeed = 0.3 + drop.depth * 0.7;
          const effectiveSpeed = drop.speed * depthSpeed;

          // Position update
          const yPos =
            (frame * effectiveSpeed + drop.id * 50) % (1080 + 100) - 50;
          const xPos = drop.x + (frame * effectiveSpeed * windX + drop.windDrift);

          // Depth-based opacity and size variation
          const depthOpacity = 0.3 + drop.depth * 0.7;
          const depthWidth = drop.width + drop.depth * 0.5;

          // Parse color to apply depth-based opacity
          let finalColor = color;
          if (color.includes('rgba')) {
            const match = color.match(/rgba\((\d+),(\d+),(\d+),([^)]+)\)/);
            if (match) {
              const [, r, g, b] = match;
              finalColor = `rgba(${r},${g},${b},${parseFloat(match[4]) * depthOpacity})`;
            }
          }

          return (
            <rect
              key={drop.id}
              x={xPos % 1920}
              y={yPos}
              width={depthWidth}
              height={drop.height}
              fill={finalColor}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
