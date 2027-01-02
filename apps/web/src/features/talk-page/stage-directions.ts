import type { PersonId, Place } from "@streetthai/talk";
import type { PlaceView } from "../daily-talk/place-view.ts";
import type { TalkScreenProps } from "../daily-talk/talk-screen.tsx";
import { view } from "../daily-talk/place-view.ts";

/** What a page does for one sentence of the story. Without it a page follows the general rules of the camera. */
export interface Direction {
  /** Another picture than that of the place: the envelope hangs at the Learner's own door. */
  readonly place?: Place | "wall";
  /** Whose door it is, where nobody on the screen says so. */
  readonly who?: PersonId;
  readonly view?: PlaceView;
  /** The picture carries the story here, so a screen reader says it. */
  readonly tells?: string;
  /** What moves: the picture jumps twice, the whole page goes to black, or the picture comes up out of the black. */
  readonly moves?: NonNullable<TalkScreenProps["moves"]>;
  /** Who somebody is before the Learner knows it. */
  readonly speaker?: string;
  /** Another rule than a card: a few pieces of a voice in the dark, or what the card in the envelope says. */
  readonly shows?: "pieces" | "one-piece" | "envelope";
  /** A bag of mango stands on Ploy's desk: on the Learner's side, or beside her coffee. */
  readonly bag?: "yours" | "hers";
  /** What happens at the Learner's own door: three bags fall on its knob, or a fourth one comes through it. */
  readonly door?: "bags-fall" | "fourth-comes";
}

/**
 * By the words of the script, so a sentence and its picture can't drift apart: a test fails for one that no script has.
 */
export const directions: Readonly<Record<string, Direction>> = {
  "It is her again.": { speaker: "A woman with keys" },
  "She means your last meal.": { view: view(2, 0.86, 0.5, 300) },
  "She holds out a banana.": { view: { ...view(1, 0.5, 0.72), clearTo: 0.83 } },
  "“Have you eaten yet?” is a friendly hello in Thailand, with care in it.": {
    view: view(1.5, 0.5, 0.5),
  },
  "You cooked far too much, and some of it was still at home. Now Ploy has it in her lunch box, and she takes a big spoon. Between friends no polite word is needed.":
    { view: view(1.6, 0.46, 0.5) },
  "Some of it was still at home. Now Ploy has it in her lunch box, and she takes a big spoon.": {
    view: view(1.6, 0.46, 0.5),
  },
  "So she takes two bananas, and one is for you.": { view: view(1.9, 0.1, 0.72) },
  "You have ordered, and she puts a plate in front of you. Is it yours?": {
    view: view(1.2, 0.42, 0.5),
  },
  "In the evening you order the same again at the stall. She puts a plate in front of you. Is it yours?":
    {
      view: view(1.2, 0.42, 0.5),
    },

  "Somebody brings food. But you haven't ordered anything.": {
    view: view(2.6, 0.85, 0.62, 372),
  },

  "An hour later three bags hang outside your door. All mango.": {
    view: { ...view(1, 0.5, 0.5, 372), isWhole: true },
    tells: "Three bags hang on the knob of your door.",
    door: "bags-fall",
  },
  "In this street people listen to you. Now somebody is knocking.": { moves: "knock" },
  "It is a fourth bag, and she holds it out to you.": {
    view: {
      ...view(1, 0.5, 0.7),
      isWhole: true,
      clearTo: 0.88,
      low: { zoom: 1.5, x: 0.667, y: 0.695 },
    },
    door: "fourth-comes",
  },
  "Her own lunch is still closed.": { view: view(1.7, 0.49, 0.52) },
  "Ploy is hungry. Say it as your landlady did.": {
    view: view(1, 0.446, 0.72, 320),
    bag: "yours",
  },
  "She has eaten half of it already.": {
    view: { ...view(1.6, 0.74, 0.72), clearTo: 0.87 },
    bag: "hers",
  },
  "Golf opens his door, but only a little.": { view: view(2.1, 0.95, 0.6) },
  "Thump. Thump.": { who: "golf", moves: "thump", view: view(2.1, 0.95, 0.6) },

  "“My leg hurts,” he says.": { view: view(1.9, 0.62, 0.66, 300) },
  "His leg hurts, so he rests. You were at the market after work, and one of your bags is for him.":
    { view: view(1.7, 0.7, 0.58) },
  "His leg hurts a little less already.": { view: view(1.25, 0.5, 0.55) },

  "It is noon, and Ploy is hungry.": { view: view(1.5, 0.75, 0.5) },
  "She looks into her pan and tastes it herself.": { view: pan() },
  "He says it to Bpâa Noi, but he looks at you.": { view: view(1.9, 0.2, 0.5) },

  "Golf is with you, and your landlady is sitting behind you. One of them has told her your story.":
    { view: view(1.7, 0.82, 0.74) },
  "He says it very fast, and goes to look for a table.": { view: pan() },
  "You sit at the last table, and the pan is loud. She asks again, and the other tables tell her your order.":
    {
      view: view(1.5, 0.3, 0.62),
    },
  "Six chillies go into the pan. Your eyes are watering already.": { place: "stall", view: pan() },
  "She laughs. One small word was missing: “not”.": {
    place: "stall",
    view: view(1.35, 0.34, 0.5, 300),
  },

  "Ploy looks up from her screen.": { view: view(1.35, 0.6, 0.36) },
  "Her lunch box is still closed.": { view: view(1.7, 0.49, 0.52, 334) },
  "You have had nothing since breakfast, and your stomach is loud.": { view: view(2, 0.86, 0.5) },
  "She takes her bag and waits for you.": { view: view(1.5, 0.75, 0.5) },
  "The food comes, and you try it.": { view: view(1.7, 0.4, 0.66) },
  "That was a whole talk in Thai.": { view: view(1.9, 0.7, 0.5) },
  "But you have your food already.": {
    view: view(1.25, 0.7, 0.5),
    tells: "On the blue stool lies a yellow helmet.",
  },

  "A man coughs and takes his yellow helmet. She asks him that every evening, and he only laughs.":
    {
      view: view(2.1, 0.8, 0.66),
    },
  "He waits at the corner after work. You show him the map.": { view: map() },
  "Now he asks you. You show him the map.": { view: map() },
  "He hasn't looked at the map. You hold your phone closer.": { view: atTheCorner() },
  "You didn't ask him that.": { view: view(1.3, 0.66, 0.5) },
  "You see your door.": { view: view(1.5, 0.3, 0.5) },

  "In the morning Golf is at the corner. He is on the phone, and he has no news for anybody.": {
    view: atTheCorner(),
  },
  "In the morning Golf calls it across the street. He thinks that the box was a joke.": {
    view: atTheCorner(),
  },
  "While she is here, there is one more thing. It sits over your door.": {
    view: view(1.6, 0.3, 0.26),
  },
  "You have eaten, and you put your money on the table. She pushes it back.": {
    view: view(1.5, 0.42, 0.46),
  },
  "She looks into her pan for a very long time.": { view: pan() },
  "She never forgets an order. So she knows very well who it was.": { view: pan() },

  "But you didn't ask him anything.": { view: map() },
  "The next morning a suitcase stands in front of your door.": {
    tells: "An old brown suitcase stands in front of your door.",
  },

  "Bpâa Noi thought of your family: “You are going home.”": { view: view(1.7, 0.8, 0.4, 262) },
  "Say it so loud that all four tables hear it.": { view: view(1.35, 0.55, 0.4) },
  "Ploy sits at home, and she can't see the street.": { view: view(1.7, 0.8, 0.4) },
  "The rain stops. Golf walks off with his suitcase. Everybody here asks this question.": {
    place: "stall",
    view: view(1.35, 0.5, 0.5),
  },
  "He walks once round the stall and sits down again.": { view: view(1.35, 0.3, 0.4) },
  "You didn't order this soup.": { view: soup(396) },

  "Golf has the same soup. And he drinks two glasses of water.": { view: view(1.35, 0.4, 0.5) },
  "A woman at the next table has seen your soup, too.": { view: nextTable() },
  "She means your Thai.": { view: nextTable() },
  "This soup is always spicy. The first spoon is wonderful. Then your ears get hot.": {
    view: soup(),
  },
  "First nobody says a word. Then she laughs.": { view: view(1.2, 0.5, 0.5, 396) },

  "She has been waiting for you, and a new bowl is steaming on the table.": { view: soup() },
  "Your ears remember the last one.": { view: view(1.9, 0.2, 0.5) },
  "You try it, and it is the best soup of your life.": { view: soup() },
  "You eat all of it, and she is coming with the next bowl.": { view: view(1.9, 0.56, 0.48) },
  "Three bowls are empty, and she is coming with the fourth.": { view: view(1.9, 0.56, 0.48) },

  "He has looked at the cards, and he wasn't allowed to. He whispers.": {
    view: view(2.1, 0.95, 0.6),
  },
  "Later a bag of oranges hangs outside your door, from nobody. But you heard keys.": {
    view: view(1.5, 0.92, 0.62),
  },
  "At two in the morning you still think about that card. Golf is awake, too. You tell him through the wall.":
    { view: view(2.1, 0.95, 0.6) },

  "A curry comes that you don't know. It is very red.": { view: curry() },
  "Beam says it very calmly, and the others laugh.": { view: view(2.1, 0.95, 0.74) },
  "Mint holds the big spoon, and everybody looks at you. You want the red one all the same.": {
    view: curry(),
  },
  "You have tried it, and for a moment you can't say anything. Beam was right.": { view: curry() },
  "Beam pushes some cucumber over to you. Then he asks, and he waits for your answer.": {
    view: beam(),
  },
  "Beam pushes the rice over to you. He thinks that you will leave again.": { view: beam() },
  "You try it, and Beam was right. He pushes the rice over to you.": { view: beam() },
  "That was lunch for four, in Thai.": { view: view(1.05, 0.5, 0.5, 396) },

  "He knows something.": { view: view(1.2, 0.5, 0.5) },
  "After work you want to see a new shop. You show him the map.": { view: map() },
  "He has eaten already. Now he asks you.": { view: view(1.6, 0.5, 0.5, 300) },
  "He says nothing. The light turns green.": { view: view(1.6, 0.74, 0.5) },
  "Late in the evening you come past the stall. Four tables are full, and everybody is listening.":
    {
      view: view(1.5, 0.3, 0.3, 540),
      moves: "goes-dark",
      tells: "The power is out. A candle burns on the long table, between the bowl and the glass.",
    },
  "Somebody is on the phone in the dark. You catch a few words.": {
    view: view(1.9, 0.32, 0.38, 300),
    shows: "pieces",
  },
  "You told that to one person.": {
    view: view(1.9, 0.32, 0.42, 150),
    shows: "one-piece",
  },
  "There is no phone. Lung Chai tells it to his motorbike.": {
    view: view(1, 0.55, 0.5, 540),
    moves: "comes-up",
    tells:
      "A motorbike at night, with a yellow helmet in its basket. The lamp is off, and its headlight shines.",
  },
  "It was the one who never says a word.": envelope(),
  "And you told him everything all the same.": envelope(),

  "She pulls out a stool for you.": { view: view(1.7, 0.8, 0.72) },
  "She holds the ladle already.": { view: pan() },
  "But nobody is allowed to know.": { place: "dinner", view: view(1.25, 0.7, 0.5) },
};

/** Where the sense breaks a long line of the Learner: the places of the words of each row. */
export const rowsOfLines: Readonly<Record<string, readonly (readonly number[])[]>> = {
  "brought-you-something": [
    [0, 1, 2],
    [3, 4],
  ],
};

function pan(): PlaceView {
  return view(1.7, 0.34, 0.55);
}

function map(): PlaceView {
  return view(1.9, 0.6, 0.42);
}

function atTheCorner(): PlaceView {
  return view(1.35, 0.68, 0.4);
}

function soup(height?: number): PlaceView {
  return view(2.3, 0.26, 0.48, height);
}

function nextTable(): PlaceView {
  return view(2, 0.33, 0.5);
}

function curry(): PlaceView {
  return view(1.7, 0.49, 0.53);
}

function beam(): PlaceView {
  return view(2, 0.1, 0.7);
}

function envelope(): Direction {
  return { place: "wall", view: view(3.3, 0.42, 0.84, 470), shows: "envelope" };
}
