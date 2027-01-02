import { view } from "../daily-talk/place-view.ts";
import type { PersonId, Place, PlaceThing, Speaker, TalkToday } from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import type { PlacePicture, StreetScene, StreetSceneName } from "../daily-talk/place.tsx";
import type { PlaceView } from "../daily-talk/place-view.ts";
import type { Speaker as SpeakerShown } from "../daily-talk/speaker-card.tsx";
import type { TalkPlaceName } from "../daily-talk/talk-classes.ts";
import type { TalkHeld } from "../days/diary-entry.ts";
import { isWallThing, type GeckoMood } from "../street-pictures/gecko.tsx";
import { isStreetThing } from "../street-pictures/street-picture.tsx";

/** One place of the street as a page shows it. */
export interface Scene {
  /** A thing that this picture doesn't have stays out of it. The mood is the gecko's, where he is in the picture. */
  readonly pictureWith: (look: Look, mood?: GeckoMood) => PlacePicture;
  readonly ground: TalkPlaceName;
  /** Where the thing of the person who speaks is, from 0 at the left edge to 1. */
  readonly pointsTo: number;
  /** Close on that thing, and wider. */
  readonly close: PlaceView;
  readonly wide: PlaceView;
  /** Where a thing that somebody's line brings has room beside them. Without it, both other views have it. */
  readonly withThing?: PlaceView;
}

/** How far the story is, as far as the pictures tell it. */
export interface StoryNow {
  /** The Evening that runs, or the one that comes next while none does. */
  readonly evening: number;
  readonly isRunning: boolean;
}

/** What the story has put into a picture, and whether it is late in it. */
export type Look = Pick<TalkToday, "things" | "isEvening">;

/** The place where somebody is. `door` is the door of whoever stands there: the Learner's own, or Golf's. */
export function sceneAt(
  place: Place,
  who: PersonId | undefined,
  story: StoryNow,
  { things = [] }: Look = {},
): Scene {
  if (place !== "door") return scenes[place];
  const [thing] = things;
  if (thing !== undefined) return { ...wall, ...viewsOfThings[thing] };
  if (who !== "golf") return wall;
  return knowsGolfsSecret(story) ? scenes.door : shutDoor;
}

function knowsGolfsSecret({ evening, isRunning }: StoryNow): boolean {
  return isRunning ? evening >= 5 : evening > 5;
}

/** The picture of a scene as the story has it now. The envelope hangs on the gecko's wall for some days. */
export function pictureOf(
  { pictureWith }: Scene,
  look: Look,
  { evening }: StoryNow,
  mood?: GeckoMood,
): PlacePicture {
  const { things = [] } = look;
  const isMissing = evening >= 15 && evening <= 17 && !things.includes("envelope");
  return pictureWith({ ...look, things: isMissing ? ["envelope", ...things] : things }, mood);
}

export interface BigTalkNamed extends Pick<TalkHeld, "name"> {
  readonly id: string;
  readonly place: Place;
}

export function bigTalkNamed(id: string | undefined): BigTalkNamed | undefined {
  const talk = street.bigTalks.find((one) => one.id === id);
  return talk && { id: talk.id, name: talk.title, place: talk.place };
}

/** Where a Big Talk is held. One that starts at the desk is about the lunch after it. */
export function sceneOfBigTalk(id: string): Scene {
  const first = bigTalkNamed(id)?.place ?? "desk";
  return scenes[first === "desk" ? "lunch-two" : first];
}

/** What *My Days* says about a Big Talk, and the picture that it has there. */
export function bigTalkInDays(id: string): Pick<TalkHeld, "name" | "picture"> {
  const { street: picture } = sceneOfBigTalk(id).pictureWith({});
  return { name: bigTalkNamed(id)?.name ?? id, picture: picture ?? "ploy/lunch-two" };
}

/** The round picture of a person. Nobody that the Learner only hears has one. */
export function shownSpeaker({ id, name, from }: Speaker, story: StoryNow): SpeakerShown {
  const picture = id === "golf" && !knowsGolfsSecret(story) ? "profiles/golf-door" : profiles[id];
  return {
    name,
    ...(picture !== undefined && { picture }),
    ...(from !== undefined && { role: from }),
  };
}

const profiles: Readonly<Record<PersonId, SpeakerShown["picture"]>> = {
  ploy: "profiles/ploy",
  cook: "profiles/cook",
  driver: "profiles/driver",
  golf: "profiles/golf",
  landlady: "profiles/landlady",
  mint: "profiles/mint",
  beam: "profiles/beam",
  seller: "profiles/seller",
  guest: "profiles/guest",
  bank: undefined,
  daughter: undefined,
  colleague: undefined,
  somebody: undefined,
};

interface AnyStreet {
  readonly street: StreetSceneName;
  readonly things: readonly PlaceThing[];
  readonly isEvening: boolean;
}

function onStreet(name: StreetSceneName, scene: Omit<Scene, "pictureWith">): Scene {
  return {
    ...scene,
    pictureWith({ things = [], isEvening = false }) {
      const picture: AnyStreet = {
        street: name,
        things: things.filter((thing) => isStreetThing(name, thing)),
        isEvening,
      };
      // SAFETY: `things` has only those of this very picture, which the line above makes sure of.
      return picture as StreetScene[StreetSceneName];
    },
  };
}

/** The wall beside the Learner's own door, where the gecko sits. */
export const wall: Scene = {
  pictureWith: ({ things = [] }, mood = "asks") => ({
    gecko: mood,
    things: things.flatMap((thing) => (isWallThing(thing) ? [thing] : [])),
  }),
  ground: "stairs",
  pointsTo: 0.82,
  close: view(1.2, 0.45, 0.44),
  wide: view(1, 0.5, 0.5),
};

/** What stands on the floor beside the door, so that no card hides it. */
const onFloor: Pick<Scene, "close" | "wide"> = {
  close: { ...view(1.06, 0.53, 0.8), clearTo: 0.98 },
  wide: { ...view(1, 0.53, 0.7), clearTo: 0.98 },
};

const viewsOfThings: Readonly<Partial<Record<PlaceThing, Pick<Scene, "close" | "wide">>>> = {
  bag: { close: view(2.6, 0.8, 0.74), wide: view(1.9, 0.8, 0.79) },
  envelope: { close: view(1.33, 0.5, 0.62), wide: view(1.12, 0.6, 0.5) },
  suitcase: { close: view(1.5, 0.7, 0.75, 396), wide: view(1.2, 0.62, 0.62, 396) },
  fan: onFloor,
  book: onFloor,
  pot: onFloor,
  "ice-bucket": onFloor,
  "two-plates": onFloor,
  "four-fans": onFloor,
  "four-books": onFloor,
  "four-pots": onFloor,
};

const shutDoor: Scene = {
  ...wall,
  close: view(2.1, 0.95, 0.6),
  wide: view(1.9, 0.95, 0.5),
};

const scenes: Readonly<Record<Place, Scene>> = {
  desk: onStreet("ploy/desk", {
    ground: "desk",
    pointsTo: 0.82,
    close: view(2, 0.86, 0.5),
    wide: view(1.35, 0.66, 0.36),
  }),
  "lunch-two": onStreet("ploy/lunch-two", {
    ground: "desk",
    pointsTo: 0.7,
    close: view(1.9, 0.66, 0.5),
    wide: view(1.25, 0.5, 0.5),
  }),
  "lunch-four": onStreet("ploy/lunch-four", {
    ground: "desk",
    pointsTo: 0.6,
    close: view(1.5, 0.5, 0.5),
    wide: view(1.2, 0.5, 0.5),
  }),
  market: onStreet("trips/market", {
    ground: "door",
    pointsTo: 0.7,
    close: view(1.5, 0.67, 0.5),
    wide: view(1.15, 0.5, 0.5),
  }),
  rain: onStreet("stall/rain", {
    ground: "ride",
    pointsTo: 0.4,
    close: view(1.45, 0.42, 0.5),
    wide: view(1.15, 0.5, 0.5),
  }),
  stall: onStreet("stall/stall", {
    ground: "stall",
    pointsTo: 0.4,
    close: view(1.7, 0.36, 0.46),
    wide: view(1.2, 0.42, 0.5),
    withThing: view(1.2, 0.42, 0.5),
  }),
  closed: onStreet("stall/closed", {
    ground: "stall",
    pointsTo: 0.5,
    close: view(1.5, 0.5, 0.5),
    wide: view(1.2, 0.5, 0.5),
  }),
  dinner: onStreet("stall/dinner", {
    ground: "stall",
    pointsTo: 0.5,
    close: view(1.5, 0.3, 0.45),
    wide: view(1.25, 0.7, 0.5),
    withThing: view(1.35, 0.3, 0.45),
  }),
  motorbike: onStreet("ride/motorbike", {
    ground: "ride",
    pointsTo: 0.75,
    close: view(1.5, 0.5, 0.48),
    wide: view(1.15, 0.57, 0.5),
  }),
  "rain-ride": onStreet("ride/rain-ride", {
    ground: "ride",
    pointsTo: 0.75,
    close: view(1.5, 0.58, 0.42),
    wide: view(1.15, 0.57, 0.5),
  }),
  traffic: onStreet("ride/traffic", {
    ground: "ride",
    pointsTo: 0.5,
    close: view(1.6, 0.74, 0.5),
    wide: view(1.15, 0.5, 0.5),
  }),
  door: onStreet("home/door", {
    ground: "door",
    pointsTo: 0.84,
    close: view(1.42, 0.95, 0.56),
    wide: view(1.28, 0.42, 0.5),
  }),
  boxing: onStreet("home/boxing", {
    ground: "door",
    pointsTo: 0.84,
    close: view(1.7, 0.7, 0.58),
    wide: view(1.25, 0.56, 0.55),
    withThing: view(1.25, 0, 0.55),
  }),
  "air-con": onStreet("home/air-con", {
    ground: "door",
    pointsTo: 0.84,
    close: view(1.5, 0.6, 0.45),
    wide: view(1.15, 0.5, 0.5),
  }),
  saturday: onStreet("home/saturday", {
    ground: "door",
    pointsTo: 0.84,
    close: view(1.5, 0.6, 0.45),
    wide: view(1.15, 0.5, 0.5),
  }),
  umbrellas: onStreet("ploy/umbrellas", {
    ground: "desk",
    pointsTo: 0.3,
    close: view(1.5, 0.3, 0.5),
    wide: view(1.1, 0.5, 0.5),
  }),
  "bus-station": onStreet("trips/bus-station", {
    ground: "ride",
    pointsTo: 0.36,
    close: view(1.7, 0.36, 0.66),
    wide: view(1.1, 0.5, 0.5),
  }),
  salt: onStreet("stall/salt", {
    ground: "ride",
    pointsTo: 0.6,
    close: view(2.2, 0.6, 0.58),
    wide: view(1.3, 0.5, 0.5),
  }),
  "ploys-home": onStreet("visits/ploys-home", {
    ground: "desk",
    pointsTo: 0.5,
    close: view(1.5, 0.5, 0.45),
    wide: view(1.15, 0.5, 0.5),
  }),
};
