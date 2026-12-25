import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseStudioPack } from "@streetthai/content";
import { afterEach, describe, expect, test } from "vitest";
import {
  creditLimit,
  CreditLimitError,
  aiApprovals,
  ApprovedLibrary,
  DoubleTextError,
  libraryFiles,
  LibraryFileError,
  parseSpending,
  readLibrary,
  RecordingInProgressError,
  recordTopic,
  refreshedPacks,
  textsFolder,
  UnknownTopicError,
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

const noApproval = "AI has not approved this text.";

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

  test("an approval that is not on main at the origin records nothing", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, ready);
    commit();
    push();
    await writeLibrary(root, complete);
    const recorder = fakeRecorder();
    const refused = { name: "RecordingRefusedError" };

    await expect(recordTopic(root, runOf("draft"), recorder.create)).rejects.toMatchObject(refused);
    commit();
    await expect(recordTopic(root, runOf("draft"), recorder.create)).rejects.toMatchObject(refused);
    expect(recorder.built).toEqual([]);

    push();
    const { pack: recorded, held } = await recordTopic(root, runOf("draft"), recorder.create);
    expect(held).toEqual([]);
    expect(recorder.built).toEqual(["recorder"]);
    expect(recorded.phrases[0]?.lines.male.clip?.url).toBe("clips/stop-here-male.mp3");
  });

  test("an approval somebody deleted in the working copy still counts, as main has it", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, complete);
    commit();
    push();
    await rm(join(root, libraryFiles.decisions));
    const recorder = fakeRecorder();
    await expect(readLibrary(workingCopy(root))).rejects.toBeInstanceOf(LibraryFileError);
    await recordTopic(root, runOf("draft"), recorder.create);
    expect(recorder.built).toEqual(["recorder"]);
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
    commit();
    push();
    const recorder = fakeRecorder();
    await expect(recordTopic(root, runOf("draft"), recorder.create)).rejects.toBeInstanceOf(
      LibraryFileError,
    );
    expect(recorder.built).toEqual([]);
  });

  test("a Topic with one doubtful item is recorded without it, and the item is named", async () => {
    const { root, commit, push } = await repository();
    const approved = aiApproved({ ...start, published: [{ ...pack, dishes: [] }] });
    await writeLibrary(root, decided(approved, "hold", ["stop-here"]));
    commit();
    push();
    const { reports, held } = await recordTopic(root, runOf("draft"), fakeRecorder().create);
    expect(held).toContainEqual({
      id: "stop-here",
      topicId: "draft",
      reasons: ["The owner holds it."],
    });
    expect(reports.map(({ id }) => id)).toContain("baht-40");
  });

  test("what main and an unmerged run spent stops the next one before it builds a recorder", async () => {
    const { root, commit, push, addWorktree } = await repository();
    await writeLibrary(root, complete);
    const spending = join(root, libraryFiles.spending);
    await writeFile(spending, JSON.stringify({ earlier: { characters: 5, credits: 5 } }));
    commit();
    push();
    await writeFile(spending, "{}");
    const credits = creditLimit - 10;
    const first = await recordTopic(root, runOf("draft"), async (meter) => {
      await meter.pay("speech", { characters: credits, credits }, async () => ({
        value: "spoken",
        credits: null,
      }));
      return fakeRecorder().create();
    });
    expect(first.credits.spent).toBe(creditLimit - 5);
    const counted = parseSpending(await readFile(spending, "utf8"));
    expect(Object.keys(counted).toSorted()).toEqual(["draft 2027-01-05T09:00:00Z", "earlier"]);
    await writeFile(spending, "{}");
    const other = join(root, "other-worktree");
    addWorktree(other);
    const recorder = fakeRecorder();
    await expect(recordTopic(other, runOf("draft"), recorder.create)).rejects.toBeInstanceOf(
      CreditLimitError,
    );
    expect(recorder.built).toEqual([]);
  });

  test("two recordings never run at once, and one that ended leaves the way free", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, complete);
    commit();
    push();
    await recordTopic(root, runOf("draft"), async () => {
      const second = recordTopic(root, runOf("draft"), fakeRecorder().create);
      await expect(second).rejects.toBeInstanceOf(RecordingInProgressError);
      return fakeRecorder().create();
    });
    const failing = recordTopic(root, runOf("draft"), async () => {
      throw new TypeError("no key");
    });
    await expect(failing).rejects.toThrow("no key");
    await recordTopic(root, runOf("draft"), fakeRecorder().create);
  });

  test("an unknown Topic builds no recorder", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, complete);
    commit();
    push();
    const recorder = fakeRecorder();
    await expect(recordTopic(root, runOf("taxi"), recorder.create)).rejects.toBeInstanceOf(
      UnknownTopicError,
    );
    expect(recorder.built).toEqual([]);
  });

  async function repository() {
    const root = await mkdtemp(join(tmpdir(), "library-"));
    const origin = await mkdtemp(join(tmpdir(), "library-origin-"));
    folders.push(root, origin);
    const git = (...args: string[]) =>
      execFileSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@t.test", ...args], {
        stdio: "pipe",
      });
    execFileSync("git", ["init", "--quiet", "--bare", origin]);
    git("init", "--quiet", "--initial-branch=main");
    git("remote", "add", "origin", origin);
    return {
      root,
      commit: () => {
        git("add", "--all");
        git("commit", "--quiet", "--no-verify", "--no-gpg-sign", "--message", "library");
      },
      push: () => git("push", "--quiet", "origin", "main"),
      addWorktree: (path: string) => git("worktree", "add", "--quiet", "--detach", path),
    };
  }
});

async function writeLibrary(root: string, library: Library): Promise<void> {
  const files: Record<string, unknown> = {
    [libraryFiles.manifest]: library.manifest,
    [libraryFiles.reviews]: library.reviews,
    [libraryFiles.nativeList]: library.nativeList,
    [libraryFiles.secondReads]: library.secondReads,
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
  return { topicId, startedAt: "2027-01-05T09:00:00Z" };
}

function fakeRecorder() {
  const built: string[] = [];
  const create = async (): Promise<Recorder> => {
    built.push("recorder");
    return {
      adapters: {
        speak: async (thai) => ({ mp3: new TextEncoder().encode(thai), credits: 1 }),
        master: async (clip) => ({ mp3: clip, lufs: -16, durationMs: 900 }),
        transcribe: async (clip) => new TextDecoder().decode(clip),
        save: async () => {},
      },
      time: async (recorded) => recorded,
      earlierReports: [],
    };
  };
  return { built, create };
}
