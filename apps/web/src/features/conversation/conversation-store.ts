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
  /**
   * Keeps the open place when it is the farthest one so far, so that a Learner who starts again can still go
   * on where they were. The first line counts as none, because Start opens it anyway, and so does the end.
   */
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

  function readPlace(): Place | undefined {
    const name = placeName();
    return places.find((place) => nameOf(place) === name);
  }

  return {
    readPlace,
    keepPlace(place) {
      const before = readPlace();
      if (place.part === "done") writePlace("");
      else if (distanceTo(place) > (before === undefined ? 0 : distanceTo(before)))
        writePlace(nameOf(place));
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

/** How far a place is from the first line. */
function distanceTo(place: Place): number {
  return places.findIndex((other) => isSamePlace(other, place));
}

/** A place by its name, so that it stays right when a later version of the app has other lines. */
function nameOf(place: Place): string {
  return "key" in place ? `${place.part} ${place.key}` : place.part;
}
