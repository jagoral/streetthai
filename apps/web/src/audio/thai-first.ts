import type { AudioPlayer } from "./audio-player.ts";
import type { ClickSounds } from "./click-sounds.ts";

export interface ThaiFirst {
  readonly audio: AudioPlayer;
  readonly clickSounds: ClickSounds;
}

/**
 * Joins the player of Audio Clips with the click sounds, so that Thai stays in front: a sound
 * that lies over a clip that goes on is quieter.
 */
export function putThaiFirst(player: AudioPlayer, sounds: ClickSounds): ThaiFirst {
  let current: symbol | undefined;
  return {
    audio: {
      load: (url) => player.load(url),
      play(url, options) {
        const clip = Symbol(url);
        current = clip;
        const end = () => {
          if (current === clip) current = undefined;
        };
        const played = player.play(url, options);
        played.then(end, end);
        return played;
      },
      prepare(url, options) {
        current = undefined;
        player.prepare(url, options);
      },
      playPart(url, part) {
        current = undefined;
        player.playPart(url, part);
      },
      stop() {
        current = undefined;
        player.stop();
      },
      hold: () => player.hold(),
      goOn: () => player.goOn(),
      setPlaybackRate: (playbackRate) => player.setPlaybackRate(playbackRate),
      clipTime: () => player.clipTime(),
    },
    clickSounds: {
      prepare: () => sounds.prepare(),
      press: (sound, isOverClip = false) =>
        sounds.press(sound, isOverClip && current !== undefined),
    },
  };
}
