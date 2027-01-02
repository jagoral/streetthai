import { expect, test } from "vitest";
import { libraryItems } from "../index.ts";
import { topics } from "../library-map.ts";
import { committed } from "./committed-library.ts";

/** What a Learner has when a reply asks something. */
type Way =
  /** A line of a card. Its Scene comes no later than the one after the question. */
  | { readonly line: string }
  /** Words in the tip of a card that the Learner has met by then. */
  | { readonly tip: string; readonly says: string }
  /** Nothing yet, and why the question stays. */
  | { readonly open: string };

const firstConversation = "The first conversation teaches the answer before the lessons.";
const yes = { line: "yes-please" };
const right = { tip: "have-this-one", says: "say châi" };

/** Every question that a reply of the free Topics asks: `card: reply` and what answers it. */
const ways: Readonly<Record<string, Way>> = {
  "hello: Hello! What's your name?": { line: "my-name-sam" },
  "my-name-sam: Where are you from?": { open: firstConversation },
  "whats-your-name: I'm Bee. And you?": { line: "my-name-sam" },
  "how-much: Which one?": { line: "have-this-one" },
  "have-this-one: This one, right?": right,
  "bottle-of-water: One bottle, right?": right,
  "bottle-of-water: Would you like ice with that?": yes,
  "it-isnt: Which one, then?": { line: "have-this-one" },
  "have-this-one: It's a bit spicy, OK?": { tip: "have-this-one", says: "mâi dâai, I can't" },
  "where-from: I'm from Bangkok. And you?": { line: "from-uk" },
  "from-uk: What's your name?": { line: "my-name-sam" },
  "live-here: Where are you from?": { line: "from-uk" },
  "on-holiday: Where are you from?": { line: "from-uk" },
  "live-here: Have you been here long?": { line: "three-days" },
  "on-holiday: How many days have you been here?": { line: "three-days" },
  "three-days: Do you like Thailand?": { line: "yes-i-like-it" },
  "nice-to-meet-you: What do you do?": { open: firstConversation },
  "im-good: Have you eaten yet?": { line: "eaten-already" },
  "eaten-yet: Not yet. Have you?": { line: "eaten-already" },
  "eaten-already: What did you have?": { tip: "eaten-already", says: "name a dish" },
  "not-yet-hungry: What would you like?": { line: "have-this-one" },
  "table-for-two: Two people, right?": { line: "thats-right" },
  "delicious: Would you like another plate?": yes,
  "work-online: What kind of work?": { tip: "work-online", says: "name your job" },
  "im-a-teacher: Do you teach in Thailand?": { line: "thats-right" },
  "work-at-a-company: Whereabouts is your company?": {
    open: "It depends on the person. The card “I live here.” shows how to name a place.",
  },
  "work-at-a-company: What kind of work?": { tip: "work-online", says: "name your job" },
  "studying: What are you studying?": { line: "learning-thai" },
  "studying: Which year are you in?": { tip: "studying", says: "second year" },
  "retired: What did you do before?": { tip: "retired", says: "your old job" },
  "sorry-what: What's your name?": { line: "my-name-sam" },
  "eat-here: What would you like?": { line: "have-this-one" },
  "not-spicy: No chili at all, right?": { line: "thats-right" },
  "no-chili: Is it okay to add pepper?": { line: "ok-can-do" },
  "less-sweet: How sweet, in percent?": { tip: "less-sweet", says: "what percent" },
  "takeaway: Do you want a spoon and fork?": yes,
  "no-bag: Would you like a receipt?": yes,
  "pay-cash: Do you have small change?": { tip: "pay-cash", says: "Say mii" },
  "to-this-place: Which lane is it?": { line: "dont-know" },
  "stop-here: Is just ahead okay?": { line: "ok-can-do" },
  "out-for-walk: Have you eaten yet?": { line: "eaten-already" },
  "im-lost: Where do you want to go?": { tip: "im-lost", says: "to show next" },
  "help-me: What happened?": { line: "call-an-ambulance" },
  "call-the-police: What happened?": {
    open: "It depends on what happened. The tip has the numbers to call.",
  },
  "to-hospital: Which hospital?": { tip: "to-hospital", says: "which hospital" },
};

const items = libraryItems(committed);
const scenes = topics.slice(0, 3).flatMap((topic) => topic.scenes);

test("a Learner of the free Topics can answer every question that a reply asks", () => {
  const asked = scenes.flatMap(({ phrases }) =>
    phrases.flatMap(({ id, replies }) =>
      replies.filter((reply) => reply.endsWith("?")).map((reply) => `${id}: ${reply}`),
    ),
  );
  expect(asked.toSorted()).toEqual(Object.keys(ways).toSorted());

  const wrong = Object.entries(ways).flatMap(([question, way]) => {
    if ("open" in way) return [];
    const now = sceneOf(question.slice(0, question.indexOf(":")));
    if ("line" in way) return sceneOf(way.line) <= now + 1 ? [] : [`${question} comes too early`];
    const isMet = sceneOf(way.tip) <= now;
    return isMet && tipOf(way.tip).includes(way.says) ? [] : [`${question} has no tip`];
  });
  expect(wrong).toEqual([]);
});

function sceneOf(id: string): number {
  const scene = scenes.findIndex(({ phrases }) => phrases.some((phrase) => phrase.id === id));
  if (scene === -1) throw new Error(`${id} is in no free Scene.`);
  return scene;
}

function tipOf(id: string): string {
  const card = items.find((item) => item.id === id)?.card;
  return card !== undefined && "tip" in card ? card.tip : "";
}
