import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  Img,
  interpolate,
} from 'remotion';
import { z } from 'zod';
import { NBC, NBC_FONTS } from '../style/palette';

/**
 * LiveStreamBG - 60-second reactive backdrop for live shows
 * Features Ken Burns motion, pulsing LIVE indicator, scan lines, and safe zone
 * Bottom 20% reserved for OBS overlays
 */

const liveStreamBGPropsSchema = z.object({
  backgroundUrl: z.string(),
  showTitle: z.string(),
});

type LiveStreamBGProps = z.infer<typeof liveStreamBGPropsSchema>;

const getKenBurnsStyle = (frame: number, fps: number) => {
  const totalFrames = 60 * fps;
  const progress = (frame % totalFrames) / totalFrames;
  const scale = interpolate(progress, [0, 1], [1.0, 1.2], {
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(progress, [0, 1], [0, 30]);
  const panY = interpolate(progress, [0, 1], [0, 20]);

  return {
    transform: `scale(${scale}) translate(${panX}px, ${panY}px)`,
  };
};

const LiveIndicator: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pulseFrequency = frame / (fps * 0.5);
  const isVisible = Math.sin(pulseFrequency * Math.PI) > 0.3;

  return (
    <div
      style={{
        position: 'absolute',
        top: 30,
        right: 30,
        zIndex: 30,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <div
        style={{
          width: 16,
          height: 16,
          borderRadius: '50%',
          backgroundColor: NBC.ACCENT_RED,
          opacity: isVisible ? 1 : 0.3,
          boxShadow: `0 0 10px ${NBC.ACCENT_RED}`,
          transition: 'opacity 0.1s ease-out',
        }}
      />
      <span
        style={{
          fontSize: 24,
          fontWeight: 'bold',
          color: NBC.ACCENT_RED,
          fontFamily: NBC_FONTS.PRIMARY,
          letterSpacing: 2,
          textShadow: `0 0 10px ${NBC.ACCENT_RED}`,
        }}
      >
        LIVE
      </span>
    </div>
  );
};

const ScanLineEffect: React.FC = () => {
  const scanLineGradient = `repeating-linear-gradient(
    0deg,
    rgba(0, 0, 0, 0.08) 0px,
    rgba(0, 0, 0, 0.08) 2px,
    transparent 2px,
    transparent 4px
  )`;

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: scanLineGradient,
        pointerEvents: 'none',
        zIndex: 20,
      }}
    />
  );
};

const BottomLeftTitle: React.FC<{ showTitle: string }> = ({ showTitle }) => {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 40,
        left: 40,
        zIndex: 25,
        maxWidth: '50%',
      }}
    >
      <div
        style={{
          fontSize: 36,
          fontWeight: 'bold',
          color: NBC.CYAN,
          fontFamily: NBC_FONTS.PRIMARY,
          textShadow: `0 0 15px ${NBC.MAGENTA}`,
          letterSpacing: 1,
          lineHeight: 1.2,
        }}
      >
        {showTitle}
      </div>
    </div>
  );
};

const SafeZoneOverlay: React.FC = () => {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: '100%',
        height: '20%',
        background: 'linear-gradient(to bottom, transparent 0%, rgba(0, 0, 0, 0.15) 100%)',
        pointerEvents: 'none',
        zIndex: 15,
      }}
    />
  );
};

export const LiveStreamBG: React.FC<LiveStreamBGProps> = ({
  backgroundUrl,
  showTitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kenBurnsStyle = getKenBurnsStyle(frame, fps);

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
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
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            ...kenBurnsStyle,
          }}
        />
      </div>
      <SafeZoneOverlay />
      <ScanLineEffect />
      <LiveIndicator />
      <BottomLeftTitle showTitle={showTitle} />
    </AbsoluteFill>
  );
};
