import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import { parseChoices } from "./choices.parse.ts";
import { isSamePlace, noChoices, places, type Choices, type Place } from "./conversation-places.ts";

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
  /**
   * The farthest line of a practice that started again at the first line, while `readPlace` is after those
   * lines. Back from the talk to an earlier line is no practice. The end of the lines ends it, and so does
   * going on with the talk.
   */
  readPractice(): Place | undefined;
  /** Whether the Learner has ever said all their lines to Bee, with or without the talk after them. */
  hasSaidLines(): boolean;
  /** Forgets both places. */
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

/**
 * `choice`: Go on after the polite word, with the landing page under that page. `resume` is the button of the
 * landing page that leads back to the kept place.
 */
export type WayIn = "start" | "choice" | "resume" | "row";

export type WayOut = "skipped" | "finished";

export const conversationKey = "streetthai.first-conversation.v1";
export const placeKey = "streetthai.first-conversation-place.v1";
export const practiceKey = "streetthai.first-conversation-practice.v1";
export const talkedKey = "streetthai.first-conversation-talked.v1";

/** Keeps the choices in the storage that `openStorage` returns, or until the app is closed when it is blocked. */
export function createConversationStore(openStorage: () => SettingStorage): ConversationStore {
  let kept: Choices | undefined;
  const farthest = createKeptPlace(openStorage, placeKey);
  const practice = createKeptPlace(openStorage, practiceKey);
  const end = createKeptPlace(openStorage, talkedKey);
  let way: WayOut | undefined;
  let wayIn: WayIn | undefined;

  function readKept(): Choices {
    try {
      return parseChoices(openStorage().getItem(conversationKey));
    } catch {
      return kept ?? noChoices;
    }
  }

  return {
    readPlace: farthest.read,
    keepPlace(place) {
      if (place.part === "done") {
        end.write(place);
        farthest.write(undefined);
        practice.write(undefined);
        return;
      }
      if (place.part === "lines" && end.read() === undefined) end.write(place);
      const left = farthest.read();
      if (left === undefined || left.part === "learn" || place.part !== "learn")
        practice.write(undefined);
      else if (distanceTo(place) === 0) practice.write(practice.read() ?? place);
      else if (practice.read() !== undefined) keepFarther(practice, place);
      if (distanceTo(place) > 0) keepFarther(farthest, place);
    },
    readPractice() {
      const place = practice.read();
      return place !== undefined && distanceTo(place) > 0 ? place : undefined;
    },
    hasSaidLines: () => end.read() !== undefined,
    forgetPlace() {
      farthest.write(undefined);
      practice.write(undefined);
    },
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

interface KeptPlace {
  read(this: void): Place | undefined;
  write(place: Place | undefined): void;
}

/** One place in the storage, or until the app is closed when it is blocked. */
function createKeptPlace(openStorage: () => SettingStorage, key: string): KeptPlace {
  let unsaved: string | undefined;

  function nameNow(): string {
    if (unsaved !== undefined) return unsaved;
    try {
      return openStorage().getItem(key) ?? "";
    } catch {
      return "";
    }
  }

  return {
    read() {
      const name = nameNow();
      return places.find((place) => nameOf(place) === name);
    },
    write(place) {
      const name = place === undefined ? "" : nameOf(place);
      if (name === nameNow()) return;
      unsaved = undefined;
      try {
        openStorage().setItem(key, name);
      } catch {
        unsaved = name;
      }
    },
  };
}

function keepFarther(kept: KeptPlace, place: Place): void {
  const before = kept.read();
  if (before === undefined || distanceTo(place) > distanceTo(before)) kept.write(place);
}

/** How far a place is from the first line. */
function distanceTo(place: Place): number {
  return places.findIndex((other) => isSamePlace(other, place));
}

/** A place by its name, so that it stays right when a later version of the app has other lines. */
function nameOf(place: Place): string {
  return "key" in place ? `${place.part} ${place.key}` : place.part;
}
