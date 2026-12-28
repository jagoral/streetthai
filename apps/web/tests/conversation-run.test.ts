import type { Voice } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  noChoices,
  places,
  type Choices,
  type Place,
} from "../src/features/conversation/conversation-places.ts";
import { noteOf, plainNote, statusOf } from "../src/features/conversation/conversation-copy.ts";
import {
  conversationButtons,
  conversationRun,
  hidesWords,
  isAsking,
  isListening,
  isSlowed,
  keyBefore,
  keyOf,
  openConversation,
  type ConversationEvent,
  type ConversationRun,
} from "../src/features/conversation/conversation-run.ts";
import {
  knownChoices,
  ownKeys,
  spelled,
  stepOf,
} from "../src/features/conversation/conversation-steps.ts";
import { writtenCountry } from "../src/features/conversation/written-country.ts";
import { conversation, manyCountries } from "./conversation-library.ts";

const polish: Choices = {
  ...noChoices,
  name: "Jo",
  country: "from-poland",
  occupation: "studying",
};

describe("line by line", () => {
  test("the neighbour speaks once the ball has landed, and the Learner's line waits for Play", () => {
    const own = after(first(), "next");
    expect(conversationButtons(own)).toEqual({ main: "play", isReady: false });
    const question = after(own, "next", "next", "next");
    expect([keyOf(question), question.saying]).toEqual(["name", { what: "line", part: "waits" }]);
    expect(conversationButtons(question).main).toBe("stop");
    const sounds = after(question, "landed");
    expect(sounds.saying?.part).toBe("sounds");
    expect(conversationButtons(said(sounds)).isReady).toBe(true);
  });

  test("the name of the recording gives way to the Learner's own, with a sound or without", () => {
    const own = after(first(), "next");
    const heard = said(after(own, "pressed", "landed"));
    const silent = after(own, "next");
    for (const run of [heard, silent]) {
      expect([keyOf(run), run.isOpen]).toEqual(["own-name", true]);
      expect(keyOf(after(run, "next"))).toBe("ask-name");
    }
    const again = after(heard, "pressed");
    expect(again.isOpen, "nobody wrote a name, so the example comes back").toBe(false);
  });

  test("a written name never leaves the line, and the note says what the recording says", () => {
    const opened = after(first(), "next", "next");
    const wrote = conversationRun(after(opened, "writes"), { type: "wrote", text: "Jo" });
    const sounds = after(wrote, "pressed", "landed");
    expect(status(sounds)).toMatch(
      /^Your turn: My name’s Jo\. chʉ̂ʉ Jo kráp\. The recording says “Sam”\. Say your own name\./,
    );
    expect(said(sounds)).toMatchObject({ isOpen: true, isHeard: true });
    const talks = at({ part: "talk", key: "own-name" }, { ...noChoices, name: "Jo" });
    expect(plain(after(talks, "pressed", "landed"))).toBe(
      "The recording says “Sam”. Say your own name.",
    );
  });

  test("a question goes on only with an answer", () => {
    const asks = at({ part: "learn", key: "ask-country" });
    expect(isAsking(asks)).toBe(true);
    expect(after(asks, "next")).toBe(asks);
    const answered = conversationRun(asks, { type: "chose-country", country: "from-poland" });
    expect(keyOf(answered)).toBe("own-country");
    expect(plain(answered)).toBe("Listen first.");
    expect(after(answered, "next").place).toEqual({ part: "learn", key: "ask-work" });
  });

  test("a country without a line is written first, and no other country stands there", () => {
    const asks = at({ part: "learn", key: "ask-country" });
    const answered = conversationRun(asks, { type: "chose-country", country: "another" });
    expect([answered.isWriting, answered.isOpen]).toEqual([true, true]);
    expect(plain(answered)).toBe(
      "If your country is not in our lists, we have no Thai name and no sound for it yet. The English name is fine. It stays on this device.",
    );
    const wrote = conversationRun(answered, { type: "wrote", text: " Brazil " });
    expect(wrote.choices).toMatchObject({ country: "another", ownCountry: "Brazil" });
    expect(status(wrote)).toBe(
      "Your turn: I’m from Brazil. maa jàak Brazil kráp. Listen first. The recording says only maa jàak. You say the rest.",
    );
    const sounds = after(wrote, "pressed", "landed");
    expect([sounds.isOpen, status(sounds)]).toEqual([true, status(wrote)]);
    expect(plain(said(sounds))).toBe("Now say it with your own country.");
    expect(after(wrote, "next").place).toEqual({ part: "learn", key: "ask-work" });
    expect(status(after(answered, "cancelled"))).toContain("I’m from … maa jàak your country kráp");
  });

  test("a country that has a line gives that line when it is written", () => {
    const own = at({ part: "learn", key: "own-country" }, { ...noChoices, country: "another" });
    const wrote = conversationRun(after(own, "writes"), {
      type: "wrote",
      text: "poland",
      country: "from-poland",
    });
    expect([wrote.isOpen, wrote.isHeard, plain(wrote)]).toEqual([false, false, "Listen first."]);
    expect(status(wrote)).toContain("I’m from Poland.");
  });

  test("the second list of countries closes with Back, and an answer from it goes on", () => {
    const asks = at({ part: "learn", key: "ask-country" });
    const open = conversationRun(asks, { type: "showed-more" });
    expect([open.showsMore, open.place]).toEqual([true, asks.place]);
    const back = after(open, "back");
    expect([back.showsMore, back.place]).toEqual([false, asks.place]);
    const irish = conversationRun(open, { type: "chose-country", country: "from-ireland" });
    expect([keyOf(irish), irish.showsMore]).toEqual(["own-country", false]);
    expect(after(irish, "back").showsMore).toBe(false);
  });

  test("the second list of jobs opens at the question about the work, and nowhere else", () => {
    const asks = at({ part: "learn", key: "ask-work" }, polish);
    const open = conversationRun(asks, { type: "showed-more" });
    expect([open.showsMore, open.place]).toEqual([true, asks.place]);
    expect(after(open, "back").showsMore).toBe(false);
    const nurse = conversationRun(open, { type: "chose-occupation", occupation: "im-a-nurse" });
    expect([keyOf(nurse), nurse.showsMore]).toEqual(["own-work", false]);
    const nice = at({ part: "learn", key: "nice" }, polish);
    expect(conversationRun(nice, { type: "showed-more" })).toBe(nice);
  });

  test("“None of these” takes the question back, and Back shows it again", () => {
    const asks = at({ part: "learn", key: "ask-work" }, polish);
    const none = conversationRun(asks, { type: "chose-occupation", occupation: "none" });
    expect([keyOf(none), keyBefore(none)]).toEqual(["nice", "own-country"]);
    const back = after(none, "back");
    expect([keyOf(back), back.choices.occupation]).toEqual(["ask-work", "none"]);
  });

  test("whoever chose “None of these” and starts the lines again is asked again", () => {
    const none: Choices = { ...polish, occupation: "none" };
    const country = at({ part: "learn", key: "own-country" }, none);
    const asks = after(country, "next");
    expect(keyOf(asks)).toBe("ask-work");
    expect(asks.choices.occupation, "opening the question deletes nothing").toBe("none");
    const online = conversationRun(asks, { type: "chose-occupation", occupation: "work-online" });
    expect([keyOf(online), online.choices.occupation]).toEqual(["own-work", "work-online"]);
  });

  test("a kept answer stays while the lines start again, and can be changed", () => {
    const country = at({ part: "learn", key: "own-country" }, polish);
    const asks = after(country, "next");
    expect([keyOf(asks), asks.choices]).toEqual(["ask-work", polish]);
    const other = conversationRun(asks, { type: "chose-occupation", occupation: "retired" });
    expect(other.choices.occupation).toBe("retired");
  });

  test("Back is silent and shows the line as heard", () => {
    const back = after(at({ part: "learn", key: "ask-name" }, polish), "back");
    expect([keyOf(back), back.saying, back.isHeard, back.isOpen]).toEqual([
      "own-name",
      undefined,
      true,
      true,
    ]);
    expect(after(first(), "back").place).toEqual(first().place);
  });

  test("the pause belongs to the first time that the longest line is said", () => {
    const nice = at({ part: "learn", key: "nice" });
    expect(plain(nice)).toBe("The recording waits after yin-dii. Say this word there.");
    expect(said(after(nice, "pressed", "landed")).hasPaused).toBe(false);
    const heard = said(after(nice, "pressed", "landed", "paused"));
    expect([heard.hasPaused, plain(heard)]).toEqual([
      true,
      "Now say all of it. Press Play to hear it again, or Slower to hear it slowly.",
    ]);
  });

  test("Slower says the line at once and slowly, and the next clip has its real speed again", () => {
    const line = at({ part: "learn", key: "nice" });
    const slow = conversationRun(line, { type: "slowed", isSlow: true });
    expect(slow.saying).toEqual({ what: "line", part: "waits", isSlow: true });
    expect(isSlowed(after(slow, "landed"))).toBe(true);
    const heard = said(after(slow, "landed"));
    expect([heard.isHeard, isSlowed(heard)]).toEqual([true, false]);
    expect(isSlowed(after(heard, "pressed"))).toBe(false);
    expect(isSlowed(after(slow, "landed", "next"))).toBe(false);
  });

  test("Slower starts a line again that already sounds, and a second tap gives it its real speed", () => {
    const sounds = after(at({ part: "learn", key: "nice" }), "pressed", "landed");
    const slow = conversationRun(sounds, { type: "slowed", isSlow: true });
    expect([slow.saying?.part, slow.turn]).toEqual(["waits", sounds.turn + 1]);
    const again = conversationRun(after(slow, "landed"), { type: "slowed", isSlow: false });
    expect([again.saying?.part, isSlowed(again), again.turn]).toEqual(["sounds", false, slow.turn]);
  });

  test("the new vowel is explained before and after the line is heard, and called to mind in Talk with Bee", () => {
    const own = after(first(), "next");
    const helps = [own, said(after(own, "pressed", "landed")), after(own, "next", "next")].map(
      (run) => noteOf(run, step(run), "male")?.letter?.letter,
    );
    expect(helps).toEqual(["ʉ", "ʉ", undefined]);
    expect(plain(at({ part: "talk", key: "own-name" }, polish))).toBe(
      "Say your name, lips spread for ʉ.",
    );
  });

  test("the first note says what the colour of a line shows, and that a tone can change a word", () => {
    expect(plain(first())).toContain(
      "The colour shows the tone of each syllable. Another tone can make another word.",
    );
  });

  test("the last line leads to the page with the Learner's lines", () => {
    const end = after(at({ part: "learn", key: "nice-too" }), "next");
    expect(end.place).toEqual({ part: "lines" });
    expect(keyOf(after(end, "back"))).toBe("nice-too");
    expect(ownKeys({ occupation: "none" })).toEqual([
      "own-hello",
      "own-name",
      "ask-name",
      "own-country",
      "nice",
    ]);
  });

  test("a clip that the browser refused does not count as heard", () => {
    const refused = after(first(), "next", "pressed", "landed", "stopped");
    expect([refused.isHeard, refused.isOpen, conversationButtons(refused).main]).toEqual([
      false,
      false,
      "play",
    ]);
  });

  test("a recording that does not load leaves the line to read, and Next works", () => {
    const failed = conversationRun(after(first(), "next", "pressed", "landed"), {
      type: "said",
      failed: true,
    });
    expect(plain(failed)).toBe("This recording did not load. You can read the line and go on.");
    expect(keyOf(after(failed, "next", "next"))).toBe("ask-name");
  });
});

describe("Talk with Bee", () => {
  const talk = after(at({ part: "lines" }, polish), "talks");

  test("starts with the Learner's own hello, and hides its words until they are asked for", () => {
    expect([keyOf(talk), hidesWords(talk)]).toEqual(["own-hello", true]);
    expect(hidesWords(after(talk, "showed-words"))).toBe(false);
    expect(hidesWords(after(talk, "pressed"))).toBe(false);
    expect(conversationButtons(talk)).toEqual({ main: "play", isReady: true });
  });

  test("Bee's English comes after the clip, and Next works while Bee speaks", () => {
    const bee = after(talk, "next");
    expect(isListening(bee)).toBe(true);
    expect(isListening(said(after(bee, "landed")))).toBe(false);
    expect(conversationButtons(bee)).toEqual({ main: "stop", isReady: false });
    expect(keyOf(after(bee, "next"))).toBe("own-name");
  });

  test("another country is never an example while it sounds", () => {
    const own = at({ part: "talk", key: "own-country" }, { ...polish, country: "another" });
    expect(plain(after(own, "pressed"))).toBe(
      "The recording says only maa jàak. You say the rest.",
    );
  });

  test("Bee's line that opens in silence shows its English", () => {
    expect(isListening(at({ part: "talk", key: "name" }, polish))).toBe(false);
  });

  test("does not ask for the work after “None of these”, and ends on the last page", () => {
    const keys: (string | undefined)[] = [];
    let run = after(at({ part: "lines" }, { ...polish, occupation: "none" }), "talks");
    while (keyOf(run) !== undefined) {
      keys.push(keyOf(run));
      run = after(run, "next");
    }
    expect(keys).toHaveLength(9);
    expect(keys).not.toContain("ask-work");
    expect(run.place).toEqual({ part: "done" });
  });

  test("a screen reader hears the task and never the hidden words", () => {
    const work = at({ part: "talk", key: "own-work" }, polish);
    expect(status(work)).toBe("Your turn: I’m studying. Say what you do.");
    expect(status(after(work, "showed-words"))).toContain(
      spelled(step(work).words[0]?.syllables ?? []),
    );
  });
});

test("the status says who, the English, the Sound Spelling and what to do", () => {
  const asks = said(
    after(at({ part: "learn", key: "own-name" }), "next", "next", "next", "next", "landed"),
  );
  expect(status(asks)).toBe(
    "Bee says: Where are you from? maa jàak nǎi ká. In a question, women say ká. Choose your country.",
  );
});

test("whoever says kâ reads why the first question ends in ká before, while and after it sounds", () => {
  const asks = at({ part: "learn", key: "ask-name" });
  const sounds = after(asks, "pressed", "landed");
  const why = "In a question, kâ becomes ká.";
  const notes = [asks, sounds, said(sounds)].map((run) => plain(run, "female"));
  expect(notes).toEqual([`Listen first. ${why}`, `Listen first. ${why}`, `Now say it. ${why}`]);
});

test("a written name stands in the line and is never empty space", () => {
  const writes = after(at({ part: "learn", key: "own-name" }), "next", "writes");
  expect(plain(writes)).toBe("Your name stays on this device. The recording does not say it.");
  const wrote = conversationRun(writes, { type: "wrote", text: "  Jo " });
  expect([wrote.choices.name, status(wrote)]).toEqual([
    "Jo",
    "Your turn: My name’s Jo. chʉ̂ʉ Jo kráp. Now say it with your own name. ʉ: This letter is a vowel. Say “oo” as in “food”, with your lips spread, not round.",
  ]);
  expect(after(writes, "cancelled").choices.name).toBe("");
});

test("a kept country or occupation that is not there any more counts as another one, or none", () => {
  const kept = { ...noChoices, name: "Jo", country: "from-atlantis", occupation: "pirate" };
  expect(knownChoices(conversation, kept)).toEqual({
    ...noChoices,
    name: "Jo",
    country: "another",
    occupation: "none",
  });
  expect(knownChoices(conversation, polish)).toEqual(polish);
  const irish = { ...polish, country: "from-ireland" };
  expect(knownChoices(manyCountries, irish)).toEqual(irish);
  expect(knownChoices(conversation, irish).country).toBe("another");
});

test("every place has its own address, also one that the choices leave out", () => {
  expect(places).toHaveLength(23);
  const none: Choices = { ...polish, occupation: "none" };
  expect(keyOf(at({ part: "talk", key: "own-work" }, none))).toBe("nice");
  const asks = at({ part: "learn", key: "ask-work" }, none);
  expect([keyOf(asks), asks.choices.occupation]).toEqual(["ask-work", "none"]);
});

type Simple = Extract<ConversationEvent, { type: PlainType }>["type"];
type PlainType =
  | "next"
  | "back"
  | "pressed"
  | "landed"
  | "paused"
  | "stopped"
  | "showed-words"
  | "writes"
  | "cancelled"
  | "talks";

function after(run: ConversationRun, ...types: readonly Simple[]): ConversationRun {
  return types.reduce((now, type) => conversationRun(now, { type }), run);
}

function said(run: ConversationRun): ConversationRun {
  return conversationRun(run, { type: "said", failed: false });
}

function at(place: Place, choices = noChoices): ConversationRun {
  return openConversation(place, choices);
}

function first(): ConversationRun {
  return at({ part: "learn", key: "hello" });
}

function step(run: ConversationRun, voice: Voice = "male") {
  return stepOf(conversation, keyOf(run) ?? "hello", { voice, choices: run.choices });
}

function plain(run: ConversationRun, voice: Voice = "male"): string {
  const note = noteOf(run, step(run, voice), voice);
  return note === undefined ? "" : plainNote(note);
}

function status(run: ConversationRun): string {
  return statusOf(run, step(run), "male");
}

test.each([
  ["Spain", "from-spain"],
  [" the netherlands ", "from-the-netherlands"],
  ["Holland", "from-the-netherlands"],
  ["USA", "from-the-us"],
  ["U.K.", "from-uk"],
  ["Brazil", undefined],
  ["", undefined],
])("the written country %j is the one of our list", (text, id) => {
  expect(writtenCountry(manyCountries, text)?.id).toBe(id);
});
