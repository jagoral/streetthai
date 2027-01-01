import { parseStudioPack } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  ApprovedLibrary,
  briefedItem,
  estimatedCredits,
  linesToRead,
  ownerPage,
  planRecording,
  publishPack,
  recordPack,
  type Library,
  type ManifestItem,
} from "../index.ts";
import { generatedPack, generatedWord, learnerLine } from "./builders.ts";
import { aiApproved, libraryOf, reviewed, topicBase } from "./library-builders.ts";

const ploy = "Ploy, a woman of 29 who lives next door,";
const soundsGood = {
  kind: "word",
  id: "sounds-good",
  situation: "You tell Ploy what you had for dinner.",
  speaker: ploy,
  intent: "Say that it sounds good.",
  sentence: "statement",
  voice: "female",
} as const;
const { voice: _voice, speaker: _speaker, ...wentHome } = { ...soundsGood, id: "went-home" };
const halfACredit = { earlier: { characters: 1000, credits: 500 } };

function talkLibrary(items: readonly ManifestItem[], published: Library["published"] = []) {
  const topic = { ...topicBase, id: "talk", items: [...items], buildUps: [] };
  return {
    ...libraryOf(parseStudioPack(generatedPack())),
    manifest: { topics: [{ ...topic, recordsInOrder: true as const }] },
    texts: new Map(items.map(({ id }) => [id, generatedWord({ line: learnerLine })])),
    published,
  };
}

test("the writer and every reader learn who says a line, and that only she does", () => {
  const library = talkLibrary([soundsGood, wentHome]);
  const { prompt } = briefedItem(soundsGood);
  expect(prompt).toContain(`${ploy} wants to: Say that it sounds good.`);
  expect(prompt).toContain("Only a woman says this line");
  expect(briefedItem(wentHome).prompt).toContain("The learner wants to: Say that");
  const read = linesToRead(reviewed({ ...library, secondReads: {} }), "gemini", ["talk"]);
  expect(read).toEqual([]);
  const open = linesToRead(library, "gemini", ["talk"]).map(({ speaker, thai }) => [speaker, thai]);
  expect(open).toContainEqual([ploy, "จอดตลาดค่ะ"]);
  expect(open).toContainEqual(["The learner", "จอดตลาด [ครับ / ค่ะ]"]);
  const [entry] = ownerPage(library).topics.flatMap((topic) => topic.items);
  expect(entry).toMatchObject({ speaker: ploy, line: { thai: "จอดตลาดค่ะ" }, female: null });
});

test("a line of one voice is approved, costs one clip, is recorded once and published", async () => {
  const library = ApprovedLibrary.open(aiApproved(talkLibrary([soundsGood])));
  expect(library.held).toEqual([]);
  const text = library.packOf("talk");
  const plan = await planRecording({
    pack: text,
    spent: halfACredit,
    earlierReports: [],
    inOrder: true,
  });
  const credits = Math.ceil("[slowly] จอดตลาดค่ะ".length / 2);
  expect(plan.spoken).toEqual([{ id: "sounds-good", voices: ["female"], credits }]);
  expect(await estimatedCredits(text, halfACredit)).toBe(credits);

  const spoken: string[] = [];
  const { pack, reports } = await recordPack(
    { library, topicId: "talk", maxAttempts: 1 },
    {
      async speak(thai, voice) {
        spoken.push(`${voice}: ${thai}`);
        return { mp3: new TextEncoder().encode(thai), credits: 1 };
      },
      master: async (mp3) => ({ mp3, lufs: -16, durationMs: 900 }),
      transcribe: async (mp3) => new TextDecoder().decode(mp3),
      align: async () => [],
      cutFrom: async (mp3) => mp3,
      save: async () => {},
    },
  );
  expect(spoken).toEqual(["female: จอดตลาดค่ะ"]);
  expect(reports.map(({ failure }) => failure)).toEqual([null]);

  const uploads: string[] = [];
  const published = await publishPack(
    { library, draft: pack, publicBaseUrl: "https://audio.test" },
    {
      readClip: async (path) => new TextEncoder().encode(path),
      upload: async (key) => {
        uploads.push(key);
      },
    },
  );
  expect(uploads).toHaveLength(1);
  const [card] = published.words;
  expect(Object.keys(card?.lines ?? {})).toEqual(["female"]);
  expect(`https://audio.test/${uploads[0]}`).toBe(card?.lines.female?.clip?.url);
});

test("a draft may lack a line that waits for credits, and never one that Learners have", () => {
  const all = aiApproved(talkLibrary([soundsGood, wentHome]));
  const { words, ...rest } = ApprovedLibrary.open(all).packOf("talk");
  const draft = { ...rest, words: words.slice(0, 1) };
  expect(ApprovedLibrary.open(all).draftProblems(draft)).toEqual([]);
  const live = ApprovedLibrary.open({ ...all, published: [{ ...rest, words }] });
  expect(live.draftProblems(draft)).toEqual(["went-home is missing from the draft."]);
  const [topic] = all.manifest.topics;
  if (topic === undefined) throw new TypeError("there is no Topic");
  const { recordsInOrder: _inOrder, ...whole } = topic;
  const asAWhole = ApprovedLibrary.open({ ...all, manifest: { topics: [whole] } });
  expect(asAWhole.draftProblems(draft)).toEqual(["went-home is missing from the draft."]);
});
