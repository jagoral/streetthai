import { createContentCatalog, voices } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { answers, answerTo } from "../src/features/phrases/answers-to-questions.ts";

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

test("a line that asks nothing, and a question without a good answer, have none", () => {
  expect(answerTo(library, nobody, "have-this-one", "Twenty baht.")).toBeUndefined();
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
