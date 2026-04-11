import { Composition } from 'remotion';
import { YouTubeSingle } from './compositions/YouTubeSingle';
import { EpisodeIntro } from './compositions/EpisodeIntro';
import { RadioLoop } from './compositions/RadioLoop';
import { LiveStreamBG } from './compositions/LiveStreamBG';
import { SocialClip } from './compositions/SocialClip';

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
          arcTitle: 'Untitled Arc',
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
          showTitle: 'Untitled Show',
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
          ctaText: 'Follow @NeonBeachClub',
        }}
      />
    </>
  );
};
