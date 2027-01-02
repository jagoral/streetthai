import type { SettingStorage } from "../../lib/device-switch.ts";
import type { NewVowel } from "../sounds/vowel-help.ts";

/** Which vowel letters that English does not have were explained on this device. Each one is explained once. */
export interface LettersTold {
  read(this: void): ReadonlySet<string>;
  tell(this: void, letter: NewVowel): void;
}

const lettersToldKey = "streetthai.letters-told.v1";

/** When the browser refuses to write, it lasts until the app closes. */
export function createLettersTold(openStorage: () => SettingStorage): LettersTold {
  let told: ReadonlySet<string> = new Set();

  function read(): ReadonlySet<string> {
    try {
      told = new Set([...told, ...(openStorage().getItem(lettersToldKey) ?? "")]);
    } catch {
      return told;
    }
    return told;
  }

  return {
    read,
    tell(letter) {
      told = new Set([...read(), letter]);
      try {
        openStorage().setItem(lettersToldKey, [...told].join(""));
      } catch {
        return;
      }
    },
  };
}
