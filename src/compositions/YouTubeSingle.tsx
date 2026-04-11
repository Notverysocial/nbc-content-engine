import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  Img,
  interpolate,
  spring,
} from 'remotion';
import { z } from 'zod';
import { NBC, NBC_DEFAULTS, NBC_FONTS } from '../style/palette';

/**
 * YouTubeSingle - Full 2-minute anime-style music video template
 * Features Ken Burns motion, title card overlay, and professional end card
 */

const youTubeSinglePropsSchema = z.object({
  backgroundUrl: z.string(),
  characterUrl: z.string(),
  trackTitle: z.string(),
  artistName: z.string(),
});

type YouTubeSingleProps = z.infer<typeof youTubeSinglePropsSchema>;

const KenBurnsEffect: React.FC<{
  frame: number;
  fps: number;
  duration: number;
  scaleStart: number;
  scaleEnd: number;
  panX?: number;
  panY?: number;
}> = ({ frame, fps, duration, scaleStart, scaleEnd, panX = 0, panY = 0 }) => {
  const progress = frame / (duration * fps);
  const scale = interpolate(progress, [0, 1], [scaleStart, scaleEnd]);
  const translateX = interpolate(progress, [0, 1], [0, panX]);
  const translateY = interpolate(progress, [0, 1], [0, panY]);

  return {
    transform: `scale(${scale}) translate(${translateX}px, ${translateY}px)`,
  };
};

const TitleCard: React.FC<{ trackTitle: string; artistName: string }> = ({
  trackTitle,
  artistName,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleStart = 15 * fps;
  const fadeOutStart = 33 * fps;
  const progress = Math.max(0, Math.min(1, (frame - titleStart) / (2 * fps)));
  const fadeOutProgress = Math.max(0, (frame - fadeOutStart) / (2 * fps));
  const opacity = interpolate(progress, [0, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const finalOpacity = opacity * (1 - fadeOutProgress);

  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center',
        opacity: finalOpacity,
        zIndex: 10,
      }}
    >
      <h1
        style={{
          fontSize: 72,
          fontWeight: 'bold',
          color: NBC.CYAN,
          margin: 0,
          fontFamily: NBC_FONTS.PRIMARY,
          textShadow: `0 0 20px ${NBC.MAGENTA}`,
          letterSpacing: 2,
        }}
      >
        {trackTitle}
      </h1>
      <p
        style={{
          fontSize: 36,
          color: NBC.MAGENTA,
          margin: '20px 0 0 0',
          fontFamily: NBC_FONTS.PRIMARY,
          letterSpacing: 1,
        }}
      >
        {artistName}
      </p>
    </div>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const endCardStart = durationInFrames - 5 * fps;
  const fadeInProgress = Math.max(0, (frame - endCardStart) / (1 * fps));
  const opacity = Math.min(1, fadeInProgress);
  if (frame < endCardStart) return null;

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG, opacity, zIndex: 20 }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
        }}
      >
        <div
          style={{
            fontSize: 64,
            fontWeight: 'bold',
            color: NBC.CYAN,
            textShadow: `0 0 30px ${NBC.MAGENTA}`,
            fontFamily: NBC_FONTS.PRIMARY,
            letterSpacing: 3,
            textAlign: 'center',
          }}
        >
          NEON BEACH CLUB
        </div>
      </div>
    </AbsoluteFill>
  );
};

const KenBurnsSequence: React.FC<{
  backgroundUrl: string;
  scaleStart: number;
  scaleEnd: number;
  panX: number;
  panY: number;
  duration: number;
}> = ({ backgroundUrl, scaleStart, scaleEnd, panX, panY, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kenBurns = KenBurnsEffect({
    frame, fps, duration, scaleStart, scaleEnd, panX, panY,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
        <Img
          src={backgroundUrl}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            ...kenBurns,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const YouTubeSingle: React.FC<YouTubeSingleProps> = ({
  backgroundUrl,
  characterUrl,
  trackTitle,
  artistName,
}) => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
      {/* Sequence 1: Establishing shot (0-25s) */}
      <Sequence from={0} durationInFrames={25 * fps}>
        <KenBurnsSequence backgroundUrl={backgroundUrl} scaleStart={1.0} scaleEnd={1.15} panX={20} panY={10} duration={25} />
      </Sequence>

      {/* Sequence 2: Medium profile (25-50s) */}
      <Sequence from={25 * fps} durationInFrames={25 * fps}>
        <KenBurnsSequence backgroundUrl={backgroundUrl} scaleStart={1.05} scaleEnd={1.2} panX={-15} panY={15} duration={25} />
      </Sequence>

      {/* Sequence 3: Close-up (50-75s) */}
      <Sequence from={50 * fps} durationInFrames={25 * fps}>
        <KenBurnsSequence backgroundUrl={backgroundUrl} scaleStart={1.1} scaleEnd={1.25} panX={25} panY={-20} duration={25} />
      </Sequence>

      {/* Sequence 4: POV (75-100s) */}
      <Sequence from={75 * fps} durationInFrames={25 * fps}>
        <KenBurnsSequence backgroundUrl={backgroundUrl} scaleStart={1.15} scaleEnd={1.3} panX={-30} panY={-15} duration={25} />
      </Sequence>

      {/* Sequence 5: Pull-back (100-120s) */}
      <Sequence from={100 * fps} durationInFrames={20 * fps}>
        <KenBurnsSequence backgroundUrl={backgroundUrl} scaleStart={1.2} scaleEnd={1.0} panX={-10} panY={5} duration={20} />
      </Sequence>

      {/* Title card overlay */}
      <Sequence from={0} durationInFrames={Infinity}>
        <TitleCard trackTitle={trackTitle} artistName={artistName} />
      </Sequence>

      {/* End card */}
      <Sequence from={0} durationInFrames={Infinity}>
        <EndCard />
      </Sequence>
    </AbsoluteFill>
  );
};
