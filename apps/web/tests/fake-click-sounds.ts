import {
  createClickSoundsSetting,
  type ClickSoundsSetting,
} from "../src/audio/click-sounds-setting.ts";
import type { ClickSound, ClickSounds } from "../src/audio/click-sounds.ts";

/** Records what it was asked to sound, in order, in `heard`. */
export class FakeClickSounds implements ClickSounds {
  readonly heard: (ClickSound | `quiet ${ClickSound}`)[] = [];
  prepared = 0;

  prepare(): Promise<void> {
    this.prepared += 1;
    return Promise.resolve();
  }

  press(sound: ClickSound, isOverClip = false): void {
    this.heard.push(isOverClip ? `quiet ${sound}` : sound);
  }
}

/** The setting on a device that has saved nothing yet, or what `saved` holds. */
export function clickSoundsSetting(saved = new Map<string, string>()): ClickSoundsSetting {
  return createClickSoundsSetting(() => ({
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => void saved.set(key, value),
  }));
}
