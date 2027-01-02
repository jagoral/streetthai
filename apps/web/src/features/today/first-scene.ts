import { placeKey, practiceKey, talkedKey } from "../conversation/conversation-store.ts";
import { lineChecksKey } from "../daily-talk/kept-lines.ts";
import { cameraStyle, geckoRatio, type PlaceView } from "../daily-talk/place-view.ts";
import type { TalkPlaceName } from "../daily-talk/talk-classes.ts";
import { talksDoneKey } from "../daily-talk/talks-done.ts";
import { firstVisitKey } from "../first-visit/first-visit-key.ts";
import { metDaysKey } from "../old-lines/met-days.ts";
import { talkRecordKey } from "../talk-page/talk-record-key.ts";
import { placesKey } from "../topics/places.ts";
import { anotherTalk } from "./another-talk.ts";
import { bananaView, deskView, wallView } from "./first-views.ts";
import type { HeightName } from "./today-heights.ts";

/** What *Today* shows before its words are known: the picture that stays, and where the words will stand. */
export interface FirstScene {
  /** The names of its drawings in `firstFiles`, from the lowest to the top one. */
  readonly files: readonly string[];
  readonly isEvening?: true;
  readonly camera: Camera;
  readonly ground: TalkPlaceName;
  readonly height: HeightName;
  /** What stands under the picture, for the marks that keep its place: `lead`, `note`, `asks`, `under` the button, and
   * `more` for a pale one. */
  readonly waits: string;
  /** The words of the large button. */
  readonly button: string;
}

export interface Camera {
  readonly ratio: number;
  readonly scale: string;
  readonly translate: string;
}

/** The scene from this day on. */
export interface KeptScene extends FirstScene {
  readonly from: string;
  /** What shows without a signal, when the next story cannot be told from the phone. */
  readonly noSignal?: FirstScene;
}

/** The scenes that the app expects for the next days. It only saves a wait, so nothing is lost without it. */
export const scenesKey = "streetthai.today-scenes.v1";

/** What `sceneToShow` needs. It runs in the HTML too, where it can reach nothing else. */
export interface KnownScenes {
  readonly keys: typeof keys;
  readonly scenes: typeof scenes;
}

/**
 * The scene of *Today* for the person whose keys `read` gives, and `undefined` for somebody quite new. The HTML has the
 * text of this function in a script, so that it runs before the first paint. So it may use only what it is given.
 */
export function sceneToShow(
  read: (key: string) => string | null,
  now: Date,
  { keys: of, scenes: known }: KnownScenes,
  isOffline: boolean,
): FirstScene | undefined {
  const text = (key: string) => read(key) ?? "";
  const night = now.getHours() < 4 ? 1 : 0;
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - night))
    .toISOString()
    .slice(0, 10);
  const done = text(of.talksDone);
  const visit = text(of.firstVisit);
  const isLeft = /"visit":\{/.test(text(of.talkRecord));
  if (!done.includes('"evening:1"') && !isLeft) {
    if (visit !== "") {
      const [, step = ""] = /"step":"([^"]+)"/.exec(visit) ?? [];
      if (
        /^(buy-soup|stairs|stairs-by-ear|whole-answer|her-word|was-it-good|go-inside|done)$/.test(
          step,
        )
      )
        return known.stairs;
      const isOfSoups = /^(your-word|her-order|his-order|written|she-asks|you-answered)$/.test(
        step,
      );
      return isOfSoups || visit.includes('"linesReady":[]') ? known.soups : known.left;
    }
    const hasMet =
      /"lines":\[\[/.test(text(of.metDays)) ||
      /"opened":\["/.test(text(of.places)) ||
      of.conversation.some((key) => text(key) !== "") ||
      text(of.lineChecks) !== "";
    return hasMet ? known.oldApp : undefined;
  }
  const isVisitOfToday = visit.includes('"step":"done"') && visit.includes(`"day":"${today}"`);
  if (isVisitOfToday && !isLeft && !done.includes('"evening:2"')) return known.bananas;
  const kept: readonly KeptScene[] = JSON.parse(read(of.scenes) ?? "[]");
  const scene = kept.findLast(({ from }) => from <= today);
  return (isOffline ? scene?.noSignal : undefined) ?? scene ?? known.wall;
}

/** The camera for a drawing of the street, or for the gecko on his wall. */
export function cameraOf(isWall: boolean, view: PlaceView): Camera {
  const ratio = isWall ? geckoRatio : streetRatio;
  const { scale, translate } = cameraStyle(ratio, view, { goesOnOutside: !isWall });
  return { ratio, scale: String(scale), translate: String(translate) };
}

const streetRatio = 164 / 112;

const atDesk = {
  files: ["ploy/desk"],
  camera: cameraOf(false, deskView),
  ground: "desk",
} as const;

const onWall = {
  files: ["gecko/asleep"],
  camera: cameraOf(true, wallView),
  ground: "stairs",
} as const;

export const scenes = {
  newHere: { ...atDesk, height: "usual", waits: "", button: "Start" },
  oldApp: { ...atDesk, height: "manyWords", waits: "lead note", button: "Talk to Ploy" },
  soups: { ...atDesk, height: "usual", waits: "", button: "Go on" },
  left: { ...atDesk, height: "manyWords", waits: "note", button: "Go on" },
  stairs: { ...onWall, height: "usual", waits: "", button: "Go on" },
  bananas: {
    ...atDesk,
    camera: cameraOf(false, bananaView),
    height: "firstDone",
    waits: "note under",
    button: anotherTalk,
  },
  wall: { ...onWall, height: "usual", waits: "lead asks", button: "Start the talk" },
} as const satisfies Readonly<Record<string, FirstScene>>;

const keys = {
  talksDone: talksDoneKey,
  firstVisit: firstVisitKey,
  talkRecord: talkRecordKey,
  metDays: metDaysKey,
  places: placesKey,
  conversation: [placeKey, practiceKey, talkedKey],
  lineChecks: lineChecksKey,
  scenes: scenesKey,
} as const;

export const knownScenes: KnownScenes = { keys, scenes };
