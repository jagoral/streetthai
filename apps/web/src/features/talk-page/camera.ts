import type { Moment, PersonId, Place } from "@streetthai/talk";
import type { GeckoTurn } from "../acts/gecko-on-wall.ts";
import type { PlacePicture } from "../daily-talk/place.tsx";
import type { PlaceView } from "../daily-talk/place-view.ts";
import type { TalkPlaceName } from "../daily-talk/talk-classes.ts";
import { thingAfter } from "../acts/acts.ts";
import { pictureOf, sceneAt, wall, type Scene, type StoryNow } from "./scenes.ts";
import { directions, type Direction } from "./stage-directions.ts";

/** What a page shows over the words of one moment. */
export interface Shot {
  readonly at: number;
  readonly place: Place;
  readonly who: PersonId | undefined;
  readonly picture: PlacePicture;
  /** The same without the bags at the door, for a page on which they move. */
  readonly behindBags: PlacePicture;
  readonly ground: TalkPlaceName;
  readonly pointsTo: number;
  readonly view: PlaceView;
  readonly direction: Direction;
  /** The Learner's own table stands there, with the cat and what the talk is about. */
  readonly hasTable: boolean;
  /** Where a bag of mango stands on Ploy's desk as the page opens. */
  readonly bag: Direction["bag"];
  /** What is at the Learner's own door while bags of mango hang there. */
  readonly door: Direction["door"] | "three" | "four";
  /** The wall of the gecko takes the place of another picture. */
  readonly isWallNew: boolean;
  /** The page is a deep blue night in both themes: the power is out in the street, until the story goes on by day. */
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
  if (staysOnTurn && last !== undefined) return { ...last, at, isWallNew: false };
  const direction = directionOf(moment);
  const who = direction.who ?? whoIsThere(moment) ?? (last?.place === place ? last.who : undefined);
  const isDone = moment.kind === "done";
  const isOnWall = isDone || direction.place === "wall";
  const scene = isOnWall ? wall : sceneAt(direction.place ?? place, who, story, moment);
  const picture = pictureOf(scene, moment, story, isDone ? "sure" : undefined);
  const { ground, pointsTo } = scene;
  const isWallNew =
    picture.gecko !== undefined && last !== undefined && last.picture.gecko === undefined;
  const hasThings = (picture.things ?? []).length > 0;
  const hasTable = isOnTable(moment, who) && scene === wall;
  const bag = direction.bag ?? (moment.kind === "line" ? last?.bag : undefined);
  const stays = moment.kind === "line" && bag !== undefined ? last?.view : undefined;
  const view = isDone
    ? hasThings
      ? wholeWall
      : doneView
    : (direction.view ?? stays ?? (hasTable ? tableView : usualView(moment, scene, last)));
  const door = doorOf(direction, picture, last);
  const isNight = isDone ? last?.isNight === true : moment.things?.includes("power-out") === true;
  return {
    at,
    place,
    who,
    picture,
    behindBags: withoutBags(picture),
    ground,
    pointsTo,
    view,
    direction,
    hasTable,
    bag,
    door,
    isWallNew,
    isNight,
  };
}

/**
 * What the page leaves to the gecko on the wall. He comes in before somebody speaks, looks
 * up where there are only words to read, and stands still beside something that the story has
 * put there, because that is what they should see. Only after a knock he goes to look.
 */
export function geckoTurn(
  { kind, told }: Moment,
  { picture, view, hasTable, direction }: Shot,
): GeckoTurn {
  if (kind === "story" && direction.moves === "knock") return "knocked";
  const isAlone = !hasTable && (picture.things ?? []).every((thing) => thing === "envelope");
  const isInSight = view.x - 0.5 / view.zoom < 0.15 && view.y - 0.5 / view.zoom < 0.4;
  if (kind === "line" || !isAlone || !isInSight) return "waits";
  if (told.some(({ is }) => is === "voice")) return "heard";
  return kind === "story" ? "told" : "waits";
}

function withoutBags(picture: PlacePicture): PlacePicture {
  if (picture.gecko === undefined) return picture;
  const things = picture.things?.filter((thing) => thing !== "three-bags") ?? [];
  return { gecko: picture.gecko, things };
}

/** The landlady asks about the mango of the evening before, and it lies on the Learner's table. */
function isOnTable(
  { evening, beat, place, things = [] }: Moment,
  who: PersonId | undefined,
): boolean {
  return (
    evening === 4 && beat === "answer" && place === "door" && things.length === 0 && who !== "golf"
  );
}

function directionOf({ told }: Pick<Moment, "told">): Direction {
  return told
    .flatMap((one) => (one.is === "sentence" ? [directions[one.text] ?? {}] : []))
    .reduce((first, next) => ({ ...next, ...first }), {});
}

function doorOf(
  { door }: Direction,
  { things = [] }: PlacePicture,
  last: Shot | undefined,
): Shot["door"] {
  if (door !== undefined) return door;
  if (!things.some((thing) => thing === "three-bags")) return undefined;
  return last?.door === "fourth-comes" || last?.door === "four" ? "four" : "three";
}

function whoIsThere(moment: Moment): PersonId | undefined {
  const voice = moment.told.findLast((one) => "who" in one);
  return voice?.who.id ?? ("to" in moment ? moment.to?.id : undefined);
}

function usualView(
  moment: Moment,
  { close, wide, withThing }: Pick<Scene, "close" | "wide" | "withThing">,
  last: Shot | undefined,
): PlaceView {
  if (withThing !== undefined && bringsThing(moment)) return withThing;
  const isHeard = moment.told.some(({ is }) => is === "voice");
  const view = isHeard && moment.kind !== "line" ? close : wide;
  const other = view === close ? wide : close;
  const isSame =
    last?.place === moment.place && last.view.zoom === view.zoom && last.view.x === view.x;
  const shown = isSame ? other : view;
  return moment.kind === "choice" || moment.kind === "your-day" ? withRoomForAnswers(shown) : shown;
}

/** Whoever speaks last in this moment brings a thing, which then stands beside their own. */
function bringsThing({ told }: Moment): boolean {
  const last = told.findLast((one) => one.is === "voice");
  return last !== undefined && thingAfter(last.clip.line) !== undefined;
}

function withRoomForAnswers(view: PlaceView): PlaceView {
  const known = lowered.get(view) ?? { ...view, height: 300 };
  lowered.set(view, known);
  return known;
}

const lowered = new WeakMap<PlaceView, PlaceView>();

/** The gecko and the whole table. */
const tableView: PlaceView = {
  zoom: 1,
  x: 0.44,
  y: 0.64,
  height: 340,
  isWhole: true,
  clearTo: 215 / 262,
};

const doneView: PlaceView = { zoom: 1.12, x: 0.42, y: 0.44, height: 254 };

const wholeWall: PlaceView = { zoom: 1, x: 0.5, y: 0.5, height: 312 };
