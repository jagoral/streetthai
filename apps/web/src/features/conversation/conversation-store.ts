import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parseChoices } from "./choices.parse.ts";
import { isSamePlace, places, type Place } from "./conversation-run.ts";
import { noChoices, type Choices } from "./conversation-steps.ts";

/**
 * What the Learner said about themselves in the first conversation. It never leaves this device. Injected
 * from the composition root (`router.tsx`) through the router context key `conversationStore`.
 */
export interface ConversationStore {
  read(): Choices;
  keep(choices: Choices): void;
  /** The place where an unfinished conversation was left, also after the app was closed. */
  readPlace(): Place | undefined;
  /** Keeps the open place. The first line counts as none, because Start opens it anyway. */
  keepPlace(place: Place): void;
  forgetPlace(): void;
  /** Notes what opens the conversation: Start on the landing page, or a row that leads back to it. */
  noteWayIn(way: WayIn): void;
  /** What opened it, once. `undefined` after a reload and for an address that was opened directly. */
  takeWayIn(): WayIn | undefined;
  /** Notes how the Learner left the conversation, for Home, which opens next. */
  noteLeft(way: WayOut): void;
  /** How they left it, until Home has shown it with `forgetLeft`. */
  left(): WayOut | undefined;
  forgetLeft(): void;
}

/** `resume` is the button of the landing page that leads back to the kept place. */
export type WayIn = "start" | "resume" | "row";

export type WayOut = "skipped" | "finished";

export const conversationKey = "streetthai.first-conversation.v1";
export const placeKey = "streetthai.first-conversation-place.v1";

/** Keeps the choices in the storage that `openStorage` returns, or until the app is closed when it is blocked. */
export function createConversationStore(openStorage: () => SettingStorage): ConversationStore {
  let kept: Choices | undefined;
  let unsavedPlace: string | undefined;
  let way: WayOut | undefined;
  let wayIn: WayIn | undefined;

  function readKept(): Choices {
    try {
      return parseChoices(openStorage().getItem(conversationKey));
    } catch {
      return kept ?? noChoices;
    }
  }

  function placeName(): string {
    if (unsavedPlace !== undefined) return unsavedPlace;
    try {
      return openStorage().getItem(placeKey) ?? "";
    } catch {
      return "";
    }
  }

  function writePlace(name: string): void {
    if (name === placeName()) return;
    unsavedPlace = undefined;
    try {
      openStorage().setItem(placeKey, name);
    } catch {
      unsavedPlace = name;
    }
  }

  return {
    readPlace() {
      const name = placeName();
      return places.find((place) => nameOf(place) === name);
    },
    keepPlace(place) {
      const [first] = places;
      writePlace(first !== undefined && isSamePlace(first, place) ? "" : nameOf(place));
    },
    forgetPlace: () => writePlace(""),
    noteWayIn(next) {
      wayIn = next;
    },
    takeWayIn() {
      const taken = wayIn;
      wayIn = undefined;
      return taken;
    },
    noteLeft(next) {
      way = next;
    },
    left: () => way,
    forgetLeft() {
      way = undefined;
    },
    read: readKept,
    keep(choices) {
      try {
        openStorage().setItem(conversationKey, JSON.stringify(choices));
        kept = undefined;
      } catch {
        kept = choices;
      }
    },
  };
}

/** A place by its name, so that it stays right when a later version of the app has other lines. */
function nameOf(place: Place): string {
  return "key" in place ? `${place.part} ${place.key}` : place.part;
}
