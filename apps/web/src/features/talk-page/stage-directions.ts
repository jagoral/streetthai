import type { PersonId, Place } from "@streetthai/talk";
import type { PlaceView } from "../daily-talk/place.tsx";
import type { WallThing } from "../street-pictures/gecko.tsx";

/** What a page does for one sentence of the story. Without it a page follows the general rules of the camera. */
export interface Direction {
  /** Another picture than that of the place: the envelope hangs at the Learner's own door. */
  readonly place?: Place | "wall";
  /** Whose door it is, where nobody on the screen says so. */
  readonly who?: PersonId;
  readonly view?: PlaceView;
  readonly things?: readonly WallThing[];
  /** The picture carries the story here, so a screen reader says it. */
  readonly tells?: string;
  /** This sentence stands large, and those before it stand small above it. */
  readonly isLarge?: true;
  /** What moves: the picture jumps twice, the whole page goes to black, or the picture comes up out of the black. */
  readonly moves?: "thump" | "goes-dark" | "comes-up";
  /** Who somebody is before the Learner knows it. */
  readonly speaker?: string;
  /** Another rule than a card: a few pieces of a voice in the dark, or what the card in the envelope says. */
  readonly shows?: "pieces" | "one-piece" | "envelope";
}

/**
 * By the words of the script, so a sentence and its picture can't drift apart: a test fails for one that no script has.
 */
export const directions: Readonly<Record<string, Direction>> = {
  "It is her again.": { speaker: "A woman with keys" },
  "So find it out yourself: tell something to one person only.": { isLarge: true },
  "She means your last meal.": { view: view(2, 0.86, 0.5, 300) },
  "So she takes two bananas, and one is for you.": { view: view(1.9, 0.62, 0.9) },
  "In the evening you order the same again at the stall. She puts a plate in front of you.": {
    view: view(1.2, 0.42, 0.5),
  },

  "An hour later three bags hang outside your door. All mango.": {
    things: ["three-bags"],
    view: view(1.2, 0.7, 0.44, 372),
    tells: "Three bags hang on the knob of your door.",
  },
  "It is a fourth bag, and she holds it out to you.": {
    things: ["three-bags"],
    view: view(1.33, 0.7, 0.44),
  },
  "Her own lunch is still closed.": { view: view(1.7, 0.42, 0.4) },
  "Ploy is hungry. Say it as your landlady did.": { view: view(1, 0.5, 0.5, 300) },
  "She has eaten half of it already.": { view: view(2, 0.86, 0.5) },
  "Golf opens his door, but only a little.": { view: view(2.1, 0.95, 0.6) },
  "Thump. Thump.": { who: "golf", isLarge: true, moves: "thump", view: view(2.1, 0.95, 0.6) },

  "It was his first class, and somebody beat him.": { isLarge: true },
  "“My leg hurts,” he says.": { view: view(1.9, 0.62, 0.66, 300) },
  "His leg hurts, so he rests. You were at the market after work, and one of your bags is for him.":
    {
      view: view(1.7, 0.62, 0.4),
    },
  "His leg hurts a little less already.": { view: view(1.25, 0.5, 0.55) },

  "That is you now. Before, you were the foreigner.": { isLarge: true },
  "Ploy looks up from her screen.": { view: view(1.35, 0.6, 0.36) },
  "Her lunch box is still closed.": { view: view(1.7, 0.42, 0.4, 334) },
  "You have had nothing since breakfast, and your stomach is loud.": { view: view(2, 0.86, 0.5) },
  "She takes her bag and waits for you.": { view: view(1.5, 0.75, 0.5) },
  "The food comes, and you try it.": { view: view(1.7, 0.42, 0.95) },
  "That was a whole talk in Thai.": { isLarge: true, view: view(1.9, 0.7, 0.3) },
  "In the evening she calls it again. But you have your food already.": {
    view: view(1.25, 0.7, 0.5),
    tells: "On the blue stool lies a yellow helmet.",
  },

  "He knows something.": { isLarge: true, view: view(1.2, 0.5, 0.5) },
  "After work you want to see a new shop. You show him the map.": { view: view(1.9, 0.58, 0.42) },
  "He has eaten already. Now he asks you.": { view: view(2, 0.24, 0.62, 300) },
  "He says nothing. The light turns green.": { view: view(1.6, 0.74, 0.5) },
  "Late in the evening you come past the stall. Four tables are full, and everybody is listening.":
    {
      place: "dinner",
      view: view(1.5, 0.2, 0.3, 540),
      moves: "goes-dark",
    },
  "Somebody is on the phone in the dark, very quietly. You catch a few words.": {
    place: "dinner",
    view: view(1.9, 0.2, 0.2, 300),
    shows: "pieces",
  },
  "You told that to one person.": {
    place: "dinner",
    view: view(1.9, 0.2, 0.2, 150),
    shows: "one-piece",
  },
  "There is no phone. Lung Chai tells it to his motorbike.": {
    view: view(1, 0.68, 0.5, 540),
    moves: "comes-up",
    tells: "A motorbike at night, with a yellow helmet in its basket.",
  },
  "It wasn't her. It was the one who never says a word.": { place: "wall", ...envelope() },
  "You knew it. And you told him everything all the same.": { place: "wall", ...envelope() },

  "She pulls out a stool for you.": { view: view(1.7, 0.8, 0.5) },
  "She holds the ladle already.": { view: view(1.7, 0.34, 0.55) },
  "But nobody is allowed to know.": { place: "dinner", view: view(1.25, 0.7, 0.5) },
};

/** Where the sense breaks a long line of the Learner: the places of the words of each row. */
export const rowsOfLines: Readonly<Record<string, readonly (readonly number[])[]>> = {
  "brought-you-something": [
    [0, 1, 2],
    [3, 4],
  ],
};

function view(zoom: number, x: number, y: number, height = 340): PlaceView {
  return { zoom, x, y, height };
}

function envelope(): Direction {
  return { view: view(3.3, 0.42, 0.84, 470), things: ["envelope"], shows: "envelope" };
}
