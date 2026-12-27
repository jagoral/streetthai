import { createContentCatalog, voices } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { answers, answerTo, openAnswerTo } from "../src/features/phrases/answers-to-questions.ts";
import { jobCatalog } from "./conversation-library.ts";

const library = createContentCatalog("user-testing", committedLibrary);
const nobody = { occupation: undefined };

test.each(answers)(
  "“$question” after $card is asked in the library, and $answer answers it with sound",
  async ({ card, question, answer, meaning }) => {
    const asked = await library.getPhrase(card);
    expect(asked?.replyVariants.map((reply) => reply.meaning)).toContain(question);
    expect(asked?.replyVariants.map((reply) => reply.meaning)).not.toContain(meaning);
    const said = await library.getPhrase(answer);
    expect(said?.meaning).toBe(meaning);
    for (const voice of voices) expect(said?.lines[voice].clip).toBeDefined();
    expect(answerTo(library, nobody, card, question)?.phrase.id).toBe(answer);
  },
);

test("an offer has both answers, and every other question has one", () => {
  const offers = answers.filter(({ card, question }) => {
    const answer = answerTo(library, nobody, card, question);
    if (answer?.or === undefined) return false;
    expect([answer.phrase.id, answer.or.phrase.id]).toEqual(["yes-please", "no-thank-you"]);
    return true;
  });
  expect(offers.map(({ question }) => question)).toEqual([
    "Would you like ice with that?",
    "Would you like another plate?",
    "Do you want a spoon and fork?",
    "Would you like a receipt?",
  ]);
});

test("without the Pass an offer has only the answers that are open", () => {
  const ice = ["bottle-of-water", "Would you like ice with that?"] as const;
  const access = { ...nobody, access: undefined };
  const withPaid = (id: string) => ({
    phrases: library.phrases.map((one) =>
      one.id === id ? { ...one, access: "pass" as const } : one,
    ),
  });
  expect(openAnswerTo(library, access, ...ice)?.or?.phrase.id).toBe("no-thank-you");
  const yes = openAnswerTo(withPaid("no-thank-you"), access, ...ice);
  expect(yes?.phrase.id).toBe("yes-please");
  expect(yes).not.toHaveProperty("or");
});

test("a line that asks nothing, and a question without a good answer, have none", () => {
  expect(answerTo(library, nobody, "from-uk", "I'm from Chiang Mai.")).toBeUndefined();
  expect(answerTo(library, nobody, "eaten-already", "What did you have?")).toBeUndefined();
  expect(answerTo(library, nobody, "thank-you", "This one, right?")).toBeUndefined();
});

test("a name, a country and a job are examples until the app knows those of the Learner", () => {
  const work = ["nice-to-meet-you", "What do you do?"] as const;
  expect(answerTo(library, nobody, ...work)).toMatchObject({ isExample: true });
  expect(answerTo(library, { occupation: "none" }, ...work)).toMatchObject({ isExample: true });
  expect(answerTo(library, { occupation: "retired" }, ...work)).toMatchObject({
    phrase: { id: "retired" },
    isExample: false,
  });
  const from = ["my-name-sam", "Where are you from?"] as const;
  expect(answerTo(library, nobody, ...from)?.isExample).toBe(true);
  const phrases = library.phrases.map((phrase) =>
    phrase.id === "from-uk" ? { ...phrase, meaning: "I'm from Canada." } : phrase,
  );
  expect(answerTo({ phrases }, nobody, ...from)?.isExample).toBe(false);
  expect(answerTo(library, nobody, "have-this-one", "This one, right?")?.isExample).toBe(false);
});

test("a job from the second list is the Learner's own answer, as a phrase or as a line of the talk", () => {
  const work = ["nice-to-meet-you", "What do you do?"] as const;
  expect(answerTo(jobCatalog, { occupation: "im-a-nurse" }, ...work)).toMatchObject({
    phrase: { id: "work-online" },
    job: "im-a-nurse",
  });
  const teacher = answerTo(library, { occupation: "im-a-teacher" }, ...work);
  expect(teacher).toMatchObject({ phrase: { id: "im-a-teacher" }, isExample: false });
  expect(teacher).not.toHaveProperty("job");
});
