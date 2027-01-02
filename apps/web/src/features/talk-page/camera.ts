import type { Moment, PersonId, Place } from "@streetthai/talk";
import type { PlacePicture, PlaceView } from "../daily-talk/place.tsx";
import type { TalkPlaceName } from "../daily-talk/talk-screen.tsx";
import { sceneAt, wallPicture, wallScene, type StoryNow } from "./scenes.ts";
import { directions, type Direction } from "./stage-directions.ts";

/** What a page shows over the words of one moment. */
export interface Shot {
  readonly at: number;
  readonly place: Place;
  readonly who: PersonId | undefined;
  readonly picture: PlacePicture;
  readonly ground: TalkPlaceName;
  readonly pointsTo: number;
  readonly view: PlaceView;
  readonly direction: Direction;
  /** The page is dark in both themes: late on evening 17, until the story goes on by day. */
  readonly isNight: boolean;
}

/**
 * Where the camera stands: close on the thing of whoever speaks, wider when it is the Learner's turn, and never twice in
 * a row with the same view of one place. A stage direction of the script comes first. A line that sounds after a turn
 * leaves the camera where the turn had it.
 */
export function shotOf(
  moment: Moment,
  story: StoryNow,
  last: Shot | undefined,
  staysOnTurn: boolean,
): Shot {
  const { at, place } = moment;
  if (staysOnTurn && last !== undefined) return { ...last, at };
  const direction = directionOf(moment);
  const who = direction.who ?? whoIsThere(moment) ?? (last?.place === place ? last.who : undefined);
  const scene =
    moment.kind === "done" || direction.place === "wall"
      ? wallScene(story)
      : sceneAt(direction.place ?? place, who, story);
  const { things } = direction;
  const picture: PlacePicture =
    moment.kind === "done"
      ? wallPicture(story, "sure")
      : things !== undefined && scene.picture.gecko !== undefined
        ? { gecko: scene.picture.gecko, things }
        : scene.picture;
  const { ground, pointsTo } = scene;
  const view = direction.view ?? usualView(moment, scene, last);
  const isLate = moment.evening === 17 && moment.beat === "stays-open";
  const isNight =
    isLate && (moment.kind === "done" ? last?.isNight === true : placesAtNight.has(place));
  return { at, place, who, picture, ground, pointsTo, view, direction, isNight };
}

export function directionOf({ told }: Pick<Moment, "told">): Direction {
  for (const one of told) {
    const direction = one.is === "sentence" ? directions[one.text] : undefined;
    if (direction !== undefined) return direction;
  }
  return {};
}

function whoIsThere(moment: Moment): PersonId | undefined {
  const voice = moment.told.findLast((one) => "who" in one);
  return voice?.who.id ?? ("to" in moment ? moment.to?.id : undefined);
}

function usualView(
  moment: Moment,
  { close, wide }: { readonly close: PlaceView; readonly wide: PlaceView },
  last: Shot | undefined,
): PlaceView {
  if (moment.kind === "done") return doneView;
  const isHeard = moment.told.some(({ is }) => is === "voice");
  const view = isHeard && moment.kind !== "line" ? close : wide;
  const other = view === close ? wide : close;
  const isSame =
    last?.place === moment.place && last.view.zoom === view.zoom && last.view.x === view.x;
  const shown = isSame ? other : view;
  return moment.kind === "choice" || moment.kind === "your-day" ? withRoomForAnswers(shown) : shown;
}

function withRoomForAnswers(view: PlaceView): PlaceView {
  const known = lowered.get(view) ?? { ...view, height: 300 };
  lowered.set(view, known);
  return known;
}

const placesAtNight: ReadonlySet<Place> = new Set(["stall", "motorbike"]);

const lowered = new WeakMap<PlaceView, PlaceView>();

const doneView: PlaceView = { zoom: 1.12, x: 0.42, y: 0.44, height: 254 };
