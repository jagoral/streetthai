import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { parseStudioPack } from "@streetthai/content";
import { afterEach, describe, expect, test } from "vitest";
import {
  creditLimit,
  aiApprovals,
  ApprovedLibrary,
  DoubleTextError,
  estimateTopic,
  keptForSecondTakes,
  libraryFiles,
  LibraryFileError,
  readLibrary,
  recordPack,
  recordTopic,
  refreshedPacks,
  textsFolder,
  workingCopy,
  type Library,
  type Recorder,
  type RecordingRun,
} from "../index.ts";
import {
  explain,
  generated,
  generatedDish,
  generatedPack,
  generatedPrice,
  questionReply,
  textPack,
  vendorReply,
} from "./builders.ts";
import {
  aiApproved,
  approvedOf,
  day,
  decided,
  fullScores,
  gateProblems,
  libraryOf,
  listed,
  read,
  reviewed,
  settled,
} from "./library-builders.ts";

const pack = parseStudioPack(textPack());
const start = libraryOf(pack);
const ready = listed(reviewed(start));
const complete = settled(start);
const ids = ["stop-here", "baht-40", "politely", "joke"];

const noCards = { phrases: [], prices: [], dishes: [], topic: undefined };

const noApproval = "AI has not approved this text.";

const onlyClipsToTime = settled(libraryOf(parseStudioPack(generatedPack())));
const goodClip = "stop-here-female";
const goodTake = {
  seed: 1,
  thai: "ค่ะ",
  credits: 9,
  transcript: "ค่ะ",
  lufs: -16,
  durationMs: 900,
  problems: [],
};
const runWithClip: RecordingRun = {
  ...runOf("draft"),
  earlierReports: [{ id: "stop-here", failure: null, takes: { [goodClip]: [goodTake] } }],
};

describe("the recording gate", () => {
  test("holds nothing in a library the owner and the native speaker settled", () => {
    expect(gateProblems(complete)).toEqual([]);
  });

  test("holds every item nobody approved, and lets the others through", () => {
    expect(gateProblems(ready)).toEqual(ids.map((id) => `${id}: ${noApproval}`));
    const library = decided(read(ready), "approve", ids.slice(1));
    expect(gateProblems(library)).toEqual([`stop-here: ${noApproval}`]);
  });

  test("keeps a held item as Learners have it, and leaves out one they never had", () => {
    const { phrases } = ApprovedLibrary.open(ready).packOf("draft");
    expect(phrases).toEqual(pack.phrases);
    const texts = new Map([["joke", generatedDish()]]);
    const unheard = { ...aiApproved(start), texts, published: [{ ...pack, dishes: [] }] };
    expect(gateProblems(unheard)).toEqual([`joke: ${noApproval}`]);
    const { dishes, prices } = ApprovedLibrary.open(unheard).packOf("draft");
    expect([dishes, prices]).toEqual([[], pack.prices]);
  });

  test("accepts an AI approval in place of the owner and the native speaker", () => {
    const library = aiApproved(start);
    expect(library.decisions).toEqual({});
    expect(library.nativeVerdicts).toEqual([]);
    expect(gateProblems(library)).toEqual([]);
  });

  test.each([
    ["hold", "The owner holds it."],
    ["change", "The owner wants another text: As agreed."],
  ])("an owner's %s wins over an AI approval", (decision, reason) => {
    expect(gateProblems(decided(aiApproved(start), decision, ["joke"]))).toEqual([
      `joke: ${reason}`,
    ]);
  });

  test("an owner's cut wins over an AI approval", () => {
    const library = decided(aiApproved(start), "cut", ["joke"]);
    expect(gateProblems(library)).toEqual([]);
    expect(ApprovedLibrary.open(library).packOf("draft").dishes).toEqual([]);
  });

  test("a native no wins over an AI approval and over the owner's, whichever came first", () => {
    const refusal = "joke: The native speaker refused this text.";
    const refused = read(listed(reviewed(start)), { refused: ["joke"] });
    const approvals = { aiApprovals: aiApproved(start).aiApprovals };
    expect(gateProblems({ ...refused, ...approvals })).toEqual([refusal]);
    const [joke] = complete.nativeVerdicts.filter(({ id }) => id === "joke");
    if (joke === undefined) throw new TypeError("nobody read the dish");
    const no = { ...joke, marks: { ...joke.marks, thai: "no" as const } };
    const later = { ...complete, ...approvals, nativeVerdicts: [...complete.nativeVerdicts, no] };
    expect(gateProblems(later)).toEqual([refusal]);
  });

  test("an AI approval of another text counts for nothing", () => {
    const texts = new Map([["joke", generatedDish()]]);
    expect(gateProblems({ ...aiApproved(start), texts })).toEqual([`joke: ${noApproval}`]);
    expect(gateProblems({ ...complete, texts })).toEqual([`joke: ${noApproval}`]);
  });

  test("a stored AI approval is checked again, so a rule that got stricter holds the item", () => {
    const library = aiApproved(start);
    expect(gateProblems({ ...library, reviews: {} })).toEqual(
      ids.map((id) => `${id}: The blind reviewer has not read this text.`),
    );
  });

  test("an item AI holds keeps its reasons and stops no other", () => {
    const weak = reviewed(start, { ...fullScores, meaning: 0 });
    const library = { ...weak, aiApprovals: aiApprovals(weak, day) };
    expect(gateProblems(library)).toEqual(ids.map((id) => `${id}: The blind reviewer failed it.`));
  });

  test.each(["hold", "cut"])("an owner who says %s settles an item with any fault", (decision) => {
    const refused = read(ready, { refused: ["joke"] });
    const others = decided(
      refused,
      "approve",
      ids.filter((id) => id !== "joke"),
    );
    const held = gateProblems(decided(others, decision, ["joke"]));
    expect(held).toEqual(decision === "hold" ? ["joke: The owner holds it."] : []);
  });

  test("the owner's approval alone still needs the native speaker where they must read", () => {
    const unread = decided(read(ready, { only: ids.slice(1) }));
    expect(gateProblems(unread)).toEqual([
      `stop-here: The native speaker has not read it. ${noApproval}`,
    ]);
  });

  test("the owner's approval counts the native list that the code draws, not only the stored one", () => {
    const { "stop-here": _dropped, ...required } = complete.nativeList.required;
    const unread = decided(read(ready, { only: ids.slice(1) }));
    const shorter = { ...unread, nativeList: { ...unread.nativeList, required } };
    expect(gateProblems(shorter)).toEqual([
      `stop-here: The native speaker has not read it. ${noApproval}`,
    ]);
  });

  test("a native no to the Thai outlives a change of the tip and of the replies", () => {
    const written = { ...start, texts: new Map([["stop-here", generated()]]) };
    const refused = read(listed(reviewed(written)), { refused: ["stop-here"] });
    const texts = new Map([
      ["stop-here", generated({ tip: "Another tip.", replies: [questionReply, vendorReply] })],
    ]);
    const other = reviewed({ ...refused, texts });
    const library = { ...other, aiApprovals: aiApprovals(other, day) };
    expect(library.aiApprovals["stop-here"]?.verdict).toBe("hold");
    expect(gateProblems(library)).toContain("stop-here: The native speaker refused this text.");
    const line = explain("ตลาด=dtà:l-làat:l *");
    const rewritten = reviewed({ ...other, texts: new Map([["stop-here", generated({ line })]]) });
    const approved = { ...rewritten, aiApprovals: aiApprovals(rewritten, day) };
    expect(approved.aiApprovals["stop-here"]).toMatchObject({ verdict: "approve", risk: "medium" });
    expect(gateProblems(approved)).toEqual([]);
    expect(gateProblems(decided(rewritten, "approve", ["stop-here"]))).toContain(
      `stop-here: The native speaker has not read it. ${noApproval}`,
    );
  });

  test("a Topic from which AI holds an unpublished item is not whole", () => {
    const texts = new Map([["joke", generatedDish()]]);
    const missing = { ...aiApproved(start), texts, published: [{ ...pack, dishes: [] }] };
    expect(ApprovedLibrary.open(missing).packOf("draft").isWhole).toBe(false);
    const held = decided(missing, "hold", ["joke"]);
    expect(ApprovedLibrary.open(held).packOf("draft").isWhole).toBe(true);
  });

  test("refuses a library that lost an item", () => {
    const topics = complete.manifest.topics.map((topic) => ({
      ...topic,
      items: topic.items.filter(({ id }) => id !== "joke"),
    }));
    expect(gateProblems({ ...complete, manifest: { topics } })).toEqual([
      "joke left the manifest. Ids are permanent: mark it cut.",
    ]);
  });

  test("refuses an empty library", () => {
    const empty = libraryOf(
      parseStudioPack(
        textPack({ topic: undefined, phrases: [], prices: [], dishes: [], words: [] }),
      ),
    );
    expect(gateProblems(empty)).toEqual(["The manifest has no items."]);
  });

  test("holds an approved text that no longer passes the checks", () => {
    const texts = new Map([["stop-here", generated({ line: explain("จอด=jɔ̀ɔt:l") })]]);
    expect(gateProblems({ ...complete, texts })).toEqual([`stop-here: ${noApproval}`]);
  });
});

describe("the pack of a Topic", () => {
  test("holds the approved texts and the clips Learners already have", () => {
    const published = parseStudioPack(generatedPack());
    expect(approvedOf(published).packOf("draft")).toEqual(published);
  });

  test("leaves a cut item out and keeps a held one as Learners have it", () => {
    const texts = new Map([["baht-40", generatedPrice()]]);
    const held = decided(decided(settled({ ...start, texts }), "hold", ["baht-40"]), "cut", [
      "joke",
    ]);
    const { prices, dishes } = ApprovedLibrary.open(held).packOf("draft");
    expect(prices).toEqual(pack.prices);
    expect(dishes).toEqual([]);
  });

  test("leaves out a Build-up that lacks a step", () => {
    const library = settled(withBuildUp());
    expect(ApprovedLibrary.open(library).packOf("draft").buildUps).toHaveLength(1);
    const without = decided(library, "cut", ["politely"]);
    expect(ApprovedLibrary.open(without).packOf("draft").buildUps).toEqual([]);
  });

  test("leaves out a Build-up with a held step that Learners do not have yet", () => {
    const library = withBuildUp([{ ...pack, words: [], buildUps: [] }]);
    const written = ids.filter((id) => id !== "politely");
    const others = decided(read(listed(reviewed(library))), "approve", written);
    const held = decided(others, "hold", ["politely"]);
    expect(ApprovedLibrary.open(held).packOf("draft").buildUps).toEqual([]);
  });

  test("leaves out a published card whose Thai the native speaker refused", () => {
    const refused = decided(read(ready, { refused: ["joke"] }), "approve", ids.slice(0, 3));
    const library = ApprovedLibrary.open(refused);
    const drafted = library.packOf("draft");
    expect(drafted.dishes).toEqual([]);
    expect(library.draftProblems(drafted)).toEqual([]);
    expect(refreshedPacks(refused).flatMap(({ dishes }) => dishes)).toEqual([]);
  });
});

describe("recording reads only what the owner merged", () => {
  const folders: string[] = [];

  afterEach(async () => {
    for (const folder of folders.splice(0)) await rm(folder, { recursive: true });
  });

  test("an approval that only the working copy has records nothing", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, ready);
    await commit();
    await push();
    await writeLibrary(root, complete);
    expect(await outcomeOf(root, runOf("draft"))).toEqual({
      refusedBy: "RecordingRefusedError",
      built: [],
    });
  });

  test("an approval that is committed but not on main at the origin records nothing", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, ready);
    await commit();
    await push();
    await writeLibrary(root, complete);
    await commit();
    expect(await outcomeOf(root, runOf("draft"))).toEqual({
      refusedBy: "RecordingRefusedError",
      built: [],
    });
  });

  test("an approval somebody deleted in the working copy still counts, as main has it", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, complete);
    await commit();
    await push();
    await rm(join(root, libraryFiles.decisions));
    const recorder = fakeRecorder();
    await expect(readLibrary(workingCopy(root))).rejects.toBeInstanceOf(LibraryFileError);
    const { pack: recorded, held } = await recordTopic(root, runOf("draft"), recorder.create);
    expect(held).toEqual([]);
    expect(recorder.built).toEqual(["recorder"]);
    expect(recorded.phrases[0]?.lines.male.clip?.url).toBe("clips/stop-here-male.mp3");
  });

  test("two texts for one item stop the library, because nobody knows which was reviewed", async () => {
    const { root } = await repository();
    await writeLibrary(root, complete);
    await mkdir(join(root, textsFolder), { recursive: true });
    for (const topic of ["taxi", "market"]) {
      const texts = JSON.stringify({ go: JSON.parse(generated()) });
      await writeFile(join(root, textsFolder, `${topic}.json`), texts);
    }
    await expect(readLibrary(workingCopy(root))).rejects.toThrow(DoubleTextError);
  });

  test("a decision file that is missing on main is an error, not an empty one", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, complete);
    await rm(join(root, libraryFiles.decisions));
    await commit();
    await push();
    expect(await outcomeOf(root, runOf("draft"))).toEqual({
      refusedBy: "LibraryFileError",
      built: [],
    });
  });

  test("a Topic with one doubtful item is recorded without it, and the item is named", async () => {
    const { root, commit, push } = await repository();
    const approved = aiApproved({ ...start, published: [{ ...pack, dishes: [] }] });
    await writeLibrary(root, decided(approved, "hold", ["stop-here"]));
    await commit();
    await push();
    const { reports, held } = await recordTopic(root, runOf("draft"), fakeRecorder().create);
    expect(held).toContainEqual({
      id: "stop-here",
      topicId: "draft",
      reasons: ["The owner holds it."],
    });
    expect(reports.map(({ id }) => id)).toContain("baht-40");
  });

  test("a Topic that could pass the credit limit builds no recorder", async () => {
    const root = await nearTheLimit(complete, 40);
    expect(await outcomeOf(root, runOf("draft"))).toEqual({
      refusedBy: "CreditLimitError",
      built: [],
    });
  });

  test("just as near the limit a Topic still starts when the draft has its clips", async () => {
    const { adapters } = await fakeRecorder().create();
    const { reports } = await recordPack(
      { library: approvedOf(pack), topicId: "draft", maxAttempts: 1, earlierReports: [] },
      adapters,
    );
    const root = await nearTheLimit(complete, 40);
    const run = { ...runOf("draft"), earlierReports: reports };
    expect(await outcomeOf(root, run)).toEqual({ refusedBy: null, built: ["recorder"] });
  });

  test("a Topic that only needs the times of its clips starts near the credit limit", async () => {
    const root = await nearTheLimit(onlyClipsToTime, 14);
    expect(await outcomeOf(root, runWithClip)).toEqual({ refusedBy: null, built: ["recorder"] });
  });

  test("just as near the limit a retake builds no recorder", async () => {
    const root = await nearTheLimit(onlyClipsToTime, 14);
    const run = { ...runWithClip, retakes: [goodClip] };
    expect(await outcomeOf(root, run)).toEqual({ refusedBy: "CreditLimitError", built: [] });
  });

  test("a retake of something that is no clip builds no recorder", async () => {
    const root = await nearTheLimit(onlyClipsToTime, 14);
    const run = { ...runWithClip, retakes: ["stop-here"] };
    expect(await outcomeOf(root, run)).toEqual({ refusedBy: "RecordingRefusedError", built: [] });
  });

  describe("a Topic that is recorded in order", () => {
    const first = lineFor("first", "ครับ ครับ ครับ");
    const second = lineFor("second", "ครับ ครับ ครับ ครับ");
    const third = lineFor("third", "ครับ ครับ");
    const costs = [first, second, third].map(({ lines }) => `[slowly] ${lines.male.thai}`.length);
    const costOf = (count: number) => costs.slice(0, count).reduce((sum, cost) => sum + cost, 0);
    const talk = parseStudioPack(textPack({ ...noCards, words: [first, second, third] }));
    const inOrder = settled(libraryOf(talk));
    const library = {
      ...inOrder,
      manifest: {
        topics: inOrder.manifest.topics.map((topic) => ({
          ...topic,
          recordsInOrder: true as const,
        })),
      },
    };

    test.each([
      ["all of them while the credits last", costOf(3), ["first", "second", "third"], []],
      ["none after the first that does not fit", costOf(2) - 1, ["first"], ["second", "third"]],
      ["none when the first does not fit", costOf(1) - 1, [], ["first", "second", "third"]],
    ])("records %s", async (_what, free, recorded, later) => {
      const root = await nearTheLimit(library, keptForSecondTakes + free);
      const recorder = fakeRecorder();
      const made = await recordTopic(root, runOf("draft"), recorder.create);
      expect(recorder.spoken).toEqual(recorded.map((id) => thaiOf(id)));
      expect(made.pack.words.map(({ id }) => id)).toEqual(recorded);
      expect(made.later.map(({ id }) => id)).toEqual(later);
      expect(made.credits.estimated).toBe(costOf(recorded.length));
    });

    test("records a line that somebody names with what is kept for second takes", async () => {
      const root = await nearTheLimit(library, costOf(3));
      const recorder = fakeRecorder();
      const { later } = await recordTopic(
        root,
        { ...runOf("draft"), only: ["second"] },
        recorder.create,
      );
      expect(recorder.spoken).toEqual([thaiOf("second")]);
      expect(later).toEqual([]);
    });

    test("is estimated from this checkout, and nothing is sent or counted", async () => {
      const root = await nearTheLimit(start, keptForSecondTakes + costOf(2));
      await writeLibrary(root, library);
      const earlier = { characters: 1, credits: creditLimit - keptForSecondTakes - costOf(2) };
      await writeFile(
        join(root, libraryFiles.spending),
        JSON.stringify({ "another run": earlier }),
      );
      const { spoken, later } = await estimateTopic(root, runOf("draft"));
      expect([spoken, later].map((items) => items.map(({ id }) => id))).toEqual([
        [],
        ["first", "second", "third"],
      ]);
      const counted = JSON.parse(await readFile(join(root, libraryFiles.spending), "utf8"));
      expect(counted).toEqual({ "another run": earlier });
    });

    function thaiOf(id: string): string {
      return talk.words.find((word) => word.id === id)?.lines.male?.thai ?? "";
    }
  });

  test("an unknown Topic builds no recorder", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, complete);
    await commit();
    await push();
    expect(await outcomeOf(root, runOf("taxi"))).toEqual({
      refusedBy: "UnknownTopicError",
      built: [],
    });
  });

  async function nearTheLimit(library: Library, left: number): Promise<string> {
    const { root, commit, push } = await repository();
    await writeLibrary(root, library);
    const earlier = { characters: creditLimit - left, credits: creditLimit - left };
    await writeFile(join(root, libraryFiles.spending), JSON.stringify({ earlier }));
    await commit();
    await push();
    return root;
  }

  /**
   * A repository that is its own origin, so that a push is one moved branch and no second repository. It is
   * laid out by hand, and one git process makes a commit, because each process costs time in every test.
   */
  async function repository() {
    const root = await mkdtemp(join(tmpdir(), "library-"));
    folders.push(root);
    const inGit = (...path: string[]) => join(root, ".git", ...path);
    await mkdir(inGit("objects"), { recursive: true });
    await mkdir(inGit("refs/heads"), { recursive: true });
    await writeFile(inGit("HEAD"), "ref: refs/heads/work\n");
    await writeFile(
      inGit("config"),
      `[core]\n\trepositoryformatversion = 0\n[remote "origin"]\n\turl = ${root}\n[maintenance]\n\tauto = false\n`,
    );
    return {
      root,
      commit: async () => {
        const input = await commitOf(root);
        execFileSync("git", ["-C", root, "fast-import", "--quiet", "--force"], { input });
      },
      push: () => copyFile(inGit("refs/heads/work"), inGit("refs/heads/main")),
    };
  }
});

/** A line that only a man says. */
function lineFor(id: string, thai: string) {
  const syllables = thai.split(" ").map(() => ({ soundSpelling: "kráp", tone: "high" }));
  const male = { thai, particle: "kráp", syllables };
  return { id, status: "generated", meaning: id, lines: { male } } as const;
}

/** Every file of the folder as one commit on the branch `work`, as `git fast-import` reads it. */
async function commitOf(root: string): Promise<string> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = entries
    .filter((entry) => entry.isFile())
    .map(({ parentPath, name }) => relative(root, join(parentPath, name)))
    .filter((path) => !path.startsWith(".git"));
  const files = await Promise.all(
    paths.map(async (path) => {
      const content = await readFile(join(root, path), "utf8");
      return `M 100644 inline ${path}\ndata ${Buffer.byteLength(content)}\n${content}\n`;
    }),
  );
  const author = "committer t <t@t.test> 1767225600 +0000";
  return `commit refs/heads/work\n${author}\ndata 7\nlibrary\ndeleteall\n${files.join("")}`;
}

async function writeLibrary(root: string, library: Library): Promise<void> {
  const files: Record<string, unknown> = {
    [libraryFiles.manifest]: library.manifest,
    [libraryFiles.reviews]: library.reviews,
    [libraryFiles.nativeList]: library.nativeList,
    [libraryFiles.secondReads]: library.secondReads,
    [libraryFiles.replyMeanings]: library.replyMeanings,
    [libraryFiles.nativeVerdicts]: library.nativeVerdicts,
    [libraryFiles.decisions]: library.decisions,
    [libraryFiles.aiApprovals]: library.aiApprovals,
    [libraryFiles.evidence]: library.evidence,
    [libraryFiles.spotChecks]: library.spotChecks,
    [libraryFiles.spending]: {},
    "src/content/packs/draft.json": library.published[0],
  };
  for (const [path, value] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), JSON.stringify(value));
  }
}

/** The library whose Topic has a Build-up that says the word "politely" and ends on a phrase. */
function withBuildUp(published = start.published): Library {
  const [topic] = start.manifest.topics;
  if (topic === undefined) throw new TypeError("the fixture has no Topic");
  const steps = [{ word: "politely" }, { word: "politely" }, { phrase: "stop-here" }];
  const topics = [{ ...topic, buildUps: [{ id: "stop-politely", steps }] }];
  return { ...start, published, manifest: { topics } };
}

function runOf(topicId: string): RecordingRun {
  return { topicId, startedAt: "2027-01-05T09:00:00Z", earlierReports: [] };
}

async function outcomeOf(root: string, run: RecordingRun) {
  const recorder = fakeRecorder();
  const error = await recordTopic(root, run, recorder.create).then(
    () => null,
    (reason: unknown) => reason,
  );
  return { refusedBy: error instanceof Error ? error.name : error, built: recorder.built };
}

function fakeRecorder() {
  const built: string[] = [];
  const spoken: string[] = [];
  const create = async (): Promise<Recorder> => {
    built.push("recorder");
    return {
      adapters: {
        speak: async (thai) => {
          spoken.push(thai);
          return { mp3: new TextEncoder().encode(thai), credits: 1 };
        },
        master: async (clip) => ({ mp3: clip, lufs: -16, durationMs: 900 }),
        align: async () => [],
        cutFrom: async (clip) => clip,
        transcribe: async (clip) => new TextDecoder().decode(clip),
        save: async () => {},
      },
      time: async (recorded) => recorded,
    };
  };
  return { built, spoken, create };
}
