import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  Img,
  interpolate,
} from 'remotion';
import { z } from 'zod';
import { NBC, NBC_FONTS, NBC_DEFAULTS } from '../style/palette';

/**
 * SocialClip - 15-second vertical (9:16) short-form clip
 * Optimized for TikTok, Reels, Shorts with fast cuts and dynamic text
 * Dimensions: 1080x1920 (portrait)
 */

const socialClipPropsSchema = z.object({
  backgroundUrl: z.string(),
  hookText: z.string(),
  ctaText: z.string(),
});

type SocialClipProps = z.infer<typeof socialClipPropsSchema>;

const FadeInText: React.FC<{
  text: string;
  startFrame: number;
  endFrame: number;
}> = ({ text, startFrame, endFrame }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame || frame > endFrame) return null;
  const progress = (frame - startFrame) / (endFrame - startFrame);
  const opacity = Math.min(1, progress * 2);
  const scale = interpolate(progress, [0, 1], [0.9, 1.0]);

  return (
    <div style={{ opacity, transform: `scale(${scale})` }}>
      {text}
    </div>
  );
};

const PulsingGlow: React.FC = () => {
  const frame = useCurrentFrame();
  const pulseProgress = (frame % 24) / 24;
  const opacity = Math.sin(pulseProgress * Math.PI) * 0.3 + 0.1;

  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '500px',
        height: '500px',
        background: `radial-gradient(
          circle,
          ${NBC.MAGENTA} 0%,
          ${NBC.CYAN} 50%,
          transparent 100%
        )`,
        opacity,
        filter: 'blur(40px)',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
};

const getCutOpacity = (frame: number, fps: number): number => {
  const cutDuration = 5 * fps;
  const frameInCut = frame % cutDuration;
  const fadeInFrames = 0.5 * fps;
  const fadeOutFrames = 0.5 * fps;

  if (frameInCut < fadeInFrames) {
    return frameInCut / fadeInFrames;
  } else if (frameInCut > cutDuration - fadeOutFrames) {
    return 1 - (frameInCut - (cutDuration - fadeOutFrames)) / fadeOutFrames;
  }
  return 1;
};

const CroppedBackground: React.FC<{ backgroundUrl: string }> = ({
  backgroundUrl,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = (frame / (15 * fps)) % 1;
  const panY = interpolate(progress, [0, 1], [0, -50]);

  return (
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
          objectPosition: 'center',
          transform: `translateY(${panY}px)`,
        }}
      />
    </div>
  );
};

const HookTextDisplay: React.FC<{ hookText: string }> = ({ hookText }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startFrame = 2 * fps;
  const endFrame = 10 * fps;
  const progress = Math.max(0, Math.min(1, (frame - startFrame) / (endFrame - startFrame)));
  const opacity = progress < 0.1 ? progress * 10 : progress > 0.9 ? (1 - progress) * 10 : 1;
  if (frame < startFrame - 12) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: '35%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center',
        maxWidth: '90%',
        opacity,
        zIndex: 10,
      }}
    >
      <div
        style={{
          fontSize: 52,
          fontWeight: 'bold',
          color: NBC.CYAN,
          fontFamily: NBC_FONTS.PRIMARY,
          textShadow: `0 0 20px ${NBC.MAGENTA}, 0 0 40px ${NBC.MAGENTA}`,
          letterSpacing: 1,
          lineHeight: 1.2,
        }}
      >
        {hookText}
      </div>
    </div>
  );
};

const CTADisplay: React.FC<{ ctaText: string }> = ({ ctaText }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startFrame = 12 * fps;
  const endFrame = 15 * fps;
  const progress = Math.max(0, Math.min(1, (frame - startFrame) / (endFrame - startFrame)));
  const opacity = progress < 0.2 ? progress * 5 : progress > 0.8 ? (1 - progress) * 5 : 1;
  if (frame < startFrame) return null;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '10%',
        left: '50%',
        transform: 'translateX(-50%)',
        textAlign: 'center',
        opacity,
        zIndex: 10,
      }}
    >
      <div
        style={{
          fontSize: 28,
          fontWeight: 'bold',
          color: NBC.MAGENTA,
          fontFamily: NBC_FONTS.PRIMARY,
          textShadow: `0 0 15px ${NBC.CYAN}`,
          letterSpacing: 0.5,
          padding: '12px 24px',
          border: `2px solid ${NBC.CYAN}`,
          borderRadius: 4,
        }}
      >
        {ctaText}
      </div>
    </div>
  );
};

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
          transparent 30%,
          rgba(0, 0, 0, 0.5) 100%
        )`,
        pointerEvents: 'none',
        zIndex: 5,
      }}
    />
  );
};

export const SocialClip: React.FC<SocialClipProps> = ({
  backgroundUrl,
  hookText,
  ctaText,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cutOpacity = getCutOpacity(frame, fps);

  return (
    <AbsoluteFill style={{ backgroundColor: NBC.DARK_BG }}>
      <div
        style={{
          opacity: cutOpacity,
          width: '100%',
          height: '100%',
        }}
      >
        <CroppedBackground backgroundUrl={backgroundUrl} />
      </div>
      <PulsingGlow />
      <VignetteOverlay />
      <HookTextDisplay hookText={hookText} />
      <CTADisplay ctaText={ctaText} />
    </AbsoluteFill>
  );
};
