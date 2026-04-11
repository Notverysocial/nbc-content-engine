import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
  interpolate,
  OffthreadVideo,
} from 'remotion';
import { z } from 'zod';
import { NBC, NBC_FONTS } from '../style/palette';

const videoLoopPropsSchema = z.object({
  videos: z.array(z.string()).min(1).max(5),
  layout: z.enum(['sequence', 'overlay', 'splitscreen']).default('sequence'),
  transitionDurationFrames: z.number().default(12),
  title: z.string().default(''),
  overlayEffects: z.boolean().default(true),
});

type VideoLoopProps = z.infer<typeof videoLoopPropsSchema>;

const VideoClipLayer: React.FC<{
  src: string;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  transitionDurationFrames: number;
  clipDurationFrames: number;
}> = ({ src, index, isFirst, isLast, transitionDurationFrames, clipDurationFrames }) => {
  const frame = useCurrentFrame();
  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [0, transitionDurationFrames], [0, 1], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      });
  const fadeOut = isLast
    ? 1
    : interpolate(frame, [clipDurationFrames - transitionDurationFrames, clipDurationFrames], [1, 0], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      });
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: fadeIn * fadeOut, zIndex: index + 1 }}>
      <OffthreadVideo src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  );
};

const SequenceLayout: React.FC<{
  videos: string[];
  transitionDurationFrames: number;
  durationInFrames: number;
}> = ({ videos, transitionDurationFrames, durationInFrames }) => {
  const clipCount = videos.length;
  const totalTransitionFrames = transitionDurationFrames * (clipCount - 1);
  const framesPerClip = Math.floor((durationInFrames + totalTransitionFrames) / clipCount);
  return (
    <>
      {videos.map((videoUrl, i) => {
        const startFrame = Math.max(0, i * (framesPerClip - transitionDurationFrames));
        return (
          <Sequence key={i} from={startFrame} durationInFrames={framesPerClip} layout="none">
            <VideoClipLayer
              src={videoUrl} index={i} isFirst={i === 0} isLast={i === clipCount - 1}
              transitionDurationFrames={transitionDurationFrames} clipDurationFrames={framesPerClip}
            />
          </Sequence>
        );
      })}
    </>
  );
};

const OverlayLayout: React.FC<{
  videos: string[];
  durationInFrames: number;
}> = ({ videos, durationInFrames }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {videos.map((videoUrl, i) => {
        const phase = (i / videos.length) * Math.PI * 2;
        const opacity = interpolate(
          Math.sin((frame / durationInFrames) * Math.PI * 2 + phase),
          [-1, 1], [0.2, i === 0 ? 1.0 : 0.6]
        );
        return (
          <div key={i} style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            opacity, zIndex: i + 1, mixBlendMode: i === 0 ? 'normal' : 'screen',
          }}>
            <OffthreadVideo src={videoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        );
      })}
    </>
  );
};

const SplitScreenLayout: React.FC<{ videos: string[] }> = ({ videos }) => {
  const panelWidth = 100 / videos.length;
  return (
    <>
      {videos.map((videoUrl, i) => (
        <div key={i} style={{
          position: 'absolute', top: 0, left: `${i * panelWidth}%`,
          width: `${panelWidth}%`, height: '100%', overflow: 'hidden', zIndex: 1,
        }}>
          <OffthreadVideo src={videoUrl} style={{
            width: `${100 * videos.length}%`, height: '100%', objectFit: 'cover',
            marginLeft: `${-i * 100}%`,
          }} />
          {i < videos.length - 1 && (
            <div style={{
              position: 'absolute', top: 0, right: 0, width: 2, height: '100%',
              background: `linear-gradient(to bottom, ${NBC.CYAN}, ${NBC.MAGENTA})`, zIndex: 2,
            }} />
          )}
        </div>
      ))}
    </>
  );
};

export const VideoLoop: React.FC<VideoLoopProps> = ({
  videos,
  layout = 'sequence',
  transitionDurationFrames = 12,
  title = '',
  overlayEffects = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const glowOpacity = interpolate(
    Math.sin((frame / fps) * Math.PI * 0.4),
    [-1, 1], [0.01, 0.06]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
      {layout === 'sequence' && (
        <SequenceLayout videos={videos} transitionDurationFrames={transitionDurationFrames} durationInFrames={durationInFrames} />
      )}
      {layout === 'overlay' && (
        <OverlayLayout videos={videos} durationInFrames={durationInFrames} />
      )}
      {layout === 'splitscreen' && <SplitScreenLayout videos={videos} />}

      {overlayEffects && (
        <>
          <div style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            background: `linear-gradient(135deg, ${NBC.CYAN}33 0%, transparent 50%, ${NBC.MAGENTA}33 100%)`,
            opacity: glowOpacity, mixBlendMode: 'screen', zIndex: 20, pointerEvents: 'none',
          }} />
          <div style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)',
            zIndex: 21, pointerEvents: 'none',
          }} />
          <div style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            background: 'radial-gradient(ellipse at center, transparent 0%, transparent 50%, rgba(0,0,0,0.6) 100%)',
            zIndex: 22, pointerEvents: 'none',
          }} />
        </>
      )}

      {title && (
        <div style={{
          position: 'absolute', bottom: 60, left: 0, width: '100%', textAlign: 'center', zIndex: 30,
          opacity: interpolate(frame, [0, 24, durationInFrames - 24, durationInFrames], [0, 1, 1, 0], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          }),
        }}>
          <div style={{
            fontFamily: NBC_FONTS.PRIMARY, fontSize: 48, fontWeight: 700, color: NBC.WHITE,
            textShadow: `0 0 20px ${NBC.CYAN}, 0 0 40px ${NBC.MAGENTA}`,
            letterSpacing: 4, textTransform: 'uppercase',
          }}>
            {title}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
