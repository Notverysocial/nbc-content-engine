import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  Img,
  interpolate,
  Easing,
} from 'remotion';
import { z } from 'zod';
import { NBC, NBC_FONTS } from '../style/palette';

const keyframeLoopPropsSchema = z.object({
  keyframes: z.array(z.string()).min(2).max(8),
  transitionStyle: z.enum(['crossfade', 'zoom', 'kenburns', 'slide']).default('crossfade'),
  loopDurationSeconds: z.number().default(30),
  overlayColor: z.string().default(''),
  title: z.string().default(''),
});

type KeyframeLoopProps = z.infer<typeof keyframeLoopPropsSchema>;

const getKeyframeState = (
  frame: number,
  totalFrames: number,
  keyframeCount: number
) => {
  const segments = keyframeCount;
  const framesPerSegment = totalFrames / segments;
  const progress = frame / totalFrames;
  const segmentIndex = Math.floor(progress * segments);
  const segmentProgress = (progress * segments) % 1;
  const fromIndex = segmentIndex % keyframeCount;
  const toIndex = (segmentIndex + 1) % keyframeCount;
  return { fromIndex, toIndex, segmentProgress, framesPerSegment };
};

const getKenBurnsTransform = (
  progress: number,
  index: number
): React.CSSProperties => {
  const zoomIn = index % 2 === 0;
  const scale = zoomIn
    ? interpolate(progress, [0, 1], [1.0, 1.15], { extrapolateRight: 'clamp' })
    : interpolate(progress, [0, 1], [1.15, 1.0], { extrapolateRight: 'clamp' });
  const panX = interpolate(progress, [0, 1], [0, index % 2 === 0 ? -3 : 3], {
    extrapolateRight: 'clamp',
  });
  const panY = interpolate(progress, [0, 1], [0, index % 2 === 0 ? -2 : 2], {
    extrapolateRight: 'clamp',
  });
  return {
    transform: `scale(${scale}) translate(${panX}%, ${panY}%)`,
  };
};

const getSlideTransform = (
  progress: number,
  isFrom: boolean
): React.CSSProperties => {
  const eased = Easing.inOut(Easing.cubic)(progress);
  if (isFrom) {
    return { transform: `translateX(${-eased * 100}%)` };
  }
  return { transform: `translateX(${(1 - eased) * 100}%)` };
};

const KeyframeLayer: React.FC<{
  src: string;
  opacity: number;
  style?: React.CSSProperties;
  zIndex: number;
}> = ({ src, opacity, style = {}, zIndex }) => (
  <div
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      opacity,
      zIndex,
      overflow: 'hidden',
      ...style,
    }}
  >
    <Img
      src={src}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
      }}
    />
  </div>
);

export const KeyframeLoop: React.FC<KeyframeLoopProps> = ({
  keyframes,
  transitionStyle = 'crossfade',
  loopDurationSeconds = 30,
  overlayColor = '',
  title = '',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const { fromIndex, toIndex, segmentProgress } = getKeyframeState(
    frame,
    durationInFrames,
    keyframes.length
  );

  const easedProgress = Easing.inOut(Easing.cubic)(segmentProgress);

  let fromOpacity = 1;
  let toOpacity = 0;
  let fromStyle: React.CSSProperties = {};
  let toStyle: React.CSSProperties = {};

  switch (transitionStyle) {
    case 'crossfade':
      fromOpacity = 1 - easedProgress;
      toOpacity = easedProgress;
      break;
    case 'zoom':
      fromOpacity = 1 - easedProgress;
      toOpacity = easedProgress;
      const zoomScale = interpolate(easedProgress, [0, 1], [1.0, 1.2], {
        extrapolateRight: 'clamp',
      });
      fromStyle = { transform: `scale(${zoomScale})` };
      toStyle = { transform: `scale(${2.2 - zoomScale})` };
      break;
    case 'kenburns':
      fromOpacity = 1 - easedProgress;
      toOpacity = easedProgress;
      fromStyle = getKenBurnsTransform(segmentProgress, fromIndex);
      toStyle = getKenBurnsTransform(0, toIndex);
      break;
    case 'slide':
      fromOpacity = 1;
      toOpacity = 1;
      fromStyle = getSlideTransform(segmentProgress, true);
      toStyle = getSlideTransform(segmentProgress, false);
      break;
  }

  const glowOpacity = interpolate(
    Math.sin((frame / fps) * Math.PI * 0.5),
    [-1, 1],
    [0.02, 0.08]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
      <KeyframeLayer
        src={keyframes[fromIndex]}
        opacity={fromOpacity}
        style={fromStyle}
        zIndex={1}
      />
      <KeyframeLayer
        src={keyframes[toIndex]}
        opacity={toOpacity}
        style={toStyle}
        zIndex={2}
      />
      {overlayColor && (
        <div
          style={{
            position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
            background: overlayColor, opacity: 0.12, mixBlendMode: 'color',
            zIndex: 3, pointerEvents: 'none',
          }}
        />
      )}
      <div
        style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          background: `linear-gradient(135deg, ${NBC.CYAN}44 0%, transparent 50%, ${NBC.MAGENTA}44 100%)`,
          opacity: glowOpacity, mixBlendMode: 'screen', zIndex: 4, pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          background: 'radial-gradient(ellipse at center, transparent 0%, transparent 50%, rgba(0,0,0,0.65) 100%)',
          zIndex: 5, pointerEvents: 'none',
        }}
      />
      {title && (
        <div
          style={{
            position: 'absolute', bottom: 60, left: 0, width: '100%', textAlign: 'center',
            zIndex: 6,
            opacity: interpolate(frame, [0, 24, durationInFrames - 24, durationInFrames], [0, 1, 1, 0], {
              extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
            }),
          }}
        >
          <div
            style={{
              fontFamily: NBC_FONTS.PRIMARY, fontSize: 48, fontWeight: 700,
              color: NBC.WHITE,
              textShadow: `0 0 20px ${NBC.CYAN}, 0 0 40px ${NBC.MAGENTA}`,
              letterSpacing: 4, textTransform: 'uppercase',
            }}
          >
            {title}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

