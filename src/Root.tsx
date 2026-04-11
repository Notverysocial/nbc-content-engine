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
          title: 'Untitled',
          description: '',
          backgroundUrl: '',
          musicUrl: '',
          logoUrl: '',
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
          episodeNumber: '',
          episodeTitle: 'Untitled',
          seasonNumber: '',
          thumbnailUrl: '',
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
          stationName: 'NBC Radio',
          frequency: '101.5 FM',
          backgroundUrl: '',
          musicUrl: '',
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
          streamTitle: 'Untitled',
          eventName: '',
          brandLogoUrl: '',
          overlayColor: '#000000',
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
          clipTitle: 'Untitled',
          captionText: '',
          backgroundUrl: '',
          accentColor: '#FF6B35',
        }}
      />
    </>
  );
};
