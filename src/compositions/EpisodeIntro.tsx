import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  Img,
  interpolate,
} from 'remotion';
import { z } from 'zod';
import { NBC, NBC_DEFAULTS, NBC_FONTS } from '../style/palette';

/**
 * EpisodeIntro - 20-second cold open for narrative episodes
 * Features typewriter effect, dynamic title card, and NBC branding
 */

const episodeIntroPropsSchema = z.object({
  hookText: z.string(),
  episodeNumber: z.number().min(1),
  seasonNumber: z.number().min(1),
  arcTitle: z.string(),
  backgroundUrl: z.string(),
});

type EpisodeIntroProps = z.infer<typeof episodeIntroPropsSchema>;

const TypewriterText: React.FC<{
  text: string;
  startFrame: number;
  charsPerFrame: number;
}> = ({ text, startFrame, charsPerFrame }) => {
  const frame = useCurrentFrame();
  const progress = Math.max(0, frame - startFrame);
  const visibleChars = Math.floor(progress * charsPerFrame);
  const displayText = text.substring(0, visibleChars);

  return (
    <span>
      {displayText}
      {visibleChars < text.length && (
        <span style={{ opacity: 0.5, animation: 'blink 0.5s infinite' }}>_</span>
      )}
    </span>
  );
};

const SequenceOne: React.FC<{
  backgroundUrl: string;
  hookText: string;
}> = ({ backgroundUrl, hookText }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = frame / (10 * fps);
  const scale = interpolate(progress, [0, 1], [1.0, 1.15], {
    extrapolateRight: 'clamp',
  });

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
            transform: `scale(${scale})`,
            transformOrigin: 'center',
          }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxWidth: '80%',
          textAlign: 'center',
          zIndex: 10,
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: 'bold',
            color: NBC.CYAN,
            fontFamily: 'Courier New, monospace',
            textShadow: `0 0 15px ${NBC.MAGENTA}`,
            lineHeight: 1.4,
            minHeight: '150px',
          }}
        >
          <TypewriterText text={hookText} startFrame={0} charsPerFrame={0.15} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SequenceTwo: React.FC<{
  backgroundUrl: string;
  episodeNumber: number;
  seasonNumber: number;
  arcTitle: string;
}> = ({ backgroundUrl, episodeNumber, seasonNumber, arcTitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = frame / (2 * fps);
  const opacity = Math.min(1, progress);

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
            filter: 'brightness(0.6)',
          }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          opacity,
          zIndex: 10,
        }}
      >
        <div
          style={{
            fontSize: 56,
            fontWeight: 'bold',
            color: NBC.CYAN,
            fontFamily: NBC_FONTS.PRIMARY,
            textShadow: `0 0 20px ${NBC.MAGENTA}`,
            letterSpacing: 2,
            marginBottom: 30,
          }}
        >
          SEASON {seasonNumber} // EPISODE {episodeNumber}
        </div>

        <div
          style={{
            fontSize: 48,
            fontWeight: 'bold',
            color: NBC.MAGENTA,
            fontFamily: NBC_FONTS.PRIMARY,
            textShadow: `0 0 15px ${NBC.CYAN}`,
            letterSpacing: 1,
          }}
        >
          {arcTitle}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SequenceThree: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = frame / (3 * fps);
  const opacity = Math.min(1, progress);
  const scale = interpolate(progress, [0, 1], [0.8, 1.0], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: NBC.DARK_BG,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          opacity,
          transform: `scale(${scale})`,
          textAlign: 'center',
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
          }}
        >
          NEON BEACH CLUB
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const EpisodeIntro: React.FC<EpisodeIntroProps> = ({
  hookText,
  episodeNumber,
  seasonNumber,
  arcTitle,
  backgroundUrl,
}) => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
      <Sequence from={0} durationInFrames={10 * fps}>
        <SequenceOne backgroundUrl={backgroundUrl} hookText={hookText} />
      </Sequence>

      <Sequence from={10 * fps} durationInFrames={7 * fps}>
        <SequenceTwo
          backgroundUrl={backgroundUrl}
          episodeNumber={episodeNumber}
          seasonNumber={seasonNumber}
          arcTitle={arcTitle}
        />
      </Sequence>

      <Sequence from={17 * fps} durationInFrames={3 * fps}>
        <SequenceThree />
      </Sequence>
    </AbsoluteFill>
  );
};
