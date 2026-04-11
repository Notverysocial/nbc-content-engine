import { Composition } from 'remotion';
import { YouTubeSingle } from './compositions/YouTubeSingle';
import { EpisodeIntro } from './compositions/EpisodeIntro';
import { RadioLoop } from './compositions/RadioLoop';
import { LiveStreamBG } from './compositions/LiveStreamBG';
import { SocialClip } from './compositions/SocialClip';
import { KeyframeLoop } from './compositions/KeyframeLoop';
import { VideoLoop } from './compositions/VideoLoop';

export const Root = () => {
  return (
    <>
      <Composition
        id="YouTubeSingle"
        component={YouTubeSingle}
        durationInFrames={2880}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{
          backgroundUrl: '',
          characterUrl: '',
          trackTitle: 'Untitled',
          artistName: 'Neon Beach Club',
        }}
      />
      <Composition
        id="EpisodeIntro"
        component={EpisodeIntro}
        durationInFrames={480}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{
          hookText: '',
          episodeNumber: 1,
          seasonNumber: 1,
          arcTitle: 'Untitled',
          backgroundUrl: '',
        }}
      />
      <Composition
        id="RadioLoop"
        component={RadioLoop}
        durationInFrames={720}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{
          backgroundUrl: '',
        }}
      />
      <Composition
        id="LiveStreamBG"
        component={LiveStreamBG}
        durationInFrames={1440}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{
          backgroundUrl: '',
          showTitle: 'The Neon Broadcast',
        }}
      />
      <Composition
        id="SocialClip"
        component={SocialClip}
        durationInFrames={360}
        fps={24}
        width={1080}
        height={1920}
        defaultProps={{
          backgroundUrl: '',
          hookText: '',
          ctaText: '',
        }}
      />
      <Composition
        id="KeyframeLoop"
        component={KeyframeLoop}
        durationInFrames={720}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{
          keyframes: [],
          transitionStyle: 'crossfade' as const,
          loopDurationSeconds: 30,
          overlayColor: '',
          title: '',
        }}
      />
      <Composition
        id="VideoLoop"
        component={VideoLoop}
        durationInFrames={720}
        fps={24}
        width={1920}
        height={1080}
        defaultProps={{
          videos: [],
          layout: 'sequence' as const,
          transitionDurationFrames: 12,
          title: '',
          overlayEffects: true,
        }}
      />
    </>
  );
};
