import { createContentCatalog, type TopicSummary } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { followingOnHome, nextOnHome } from "../src/features/topics/next-phrase.ts";
import { doneIds } from "../src/features/topics/opened-phrases.ts";
import { noPlaces, placesAfter, type Places } from "../src/features/topics/places.ts";

const { topics } = createContentCatalog("user-testing", committedLibrary);
const course = topics.filter(({ access }) => access === "free").flatMap(idsOf);

/** The free phrases as they stood until "I'm from the UK." went to day 1 and "What do you do?" to day 6. */
const before = movedBehind(
  movedBehind(course, "from-uk", "where-from"),
  "what-do-you-do",
  "where-toilet",
);

test("only the two answers have moved, and no free phrase came or went", () => {
  expect(before.toSorted()).toEqual(course.toSorted());
  expect(before.indexOf("from-uk")).toBe(before.indexOf("where-from") + 1);
  expect(before.indexOf("what-do-you-do")).toBe(before.indexOf("work-online") - 1);
});

test("wherever a Learner stood in the old order, Home shows each phrase that they have not seen once, and no other", () => {
  for (let count = 0; count < before.length; count += 1) {
    const met = before.slice(0, count);
    const unseen = before.slice(count);
    const shown = walkHome(met);
    const place = `after ${met.at(-1) ?? "nothing"}`;
    expect(shown.toSorted(), `${place}, Home shows`).toEqual(unseen.toSorted());
    const back = shown.filter(
      (id, index) => course.indexOf(id) < course.indexOf(shown[index - 1] ?? id),
    );
    expect(back.length, `${place}, Home goes back for ${back.join(", ")}`).toBeLessThanOrEqual(1);
  }
});

/** What Home shows from here to the end of the free phrases, when each one is heard. */
function walkHome(met: readonly string[]): readonly string[] {
  let places = met.reduce<Places>((kept, id) => placesAfter(kept, { id }), noPlaces);
  const shown: string[] = [];
  let next = nextOnHome(topics, places, false);
  while (next !== undefined && !next.isRepeat && shown.length <= course.length) {
    shown.push(next.phrase.id);
    const following = followingOnHome(topics, places, false, next);
    places = placesAfter(places, next.phrase);
    next = following;
  }
  expect([...doneIds(places)]).toEqual(expect.arrayContaining([...met]));
  return shown;
}

function movedBehind(ids: readonly string[], id: string, other: string): readonly string[] {
  const others = ids.filter((each) => each !== id);
  return others.toSpliced(others.indexOf(other) + 1, 0, id);
}

function idsOf({ scenes }: TopicSummary): readonly string[] {
  return scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id));
}
