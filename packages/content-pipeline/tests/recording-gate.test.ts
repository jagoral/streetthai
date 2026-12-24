import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseStudioPack } from "@streetthai/content";
import { afterEach, describe, expect, test } from "vitest";
import {
  ApprovedLibrary,
  DoubleTextError,
  libraryFiles,
  LibraryFileError,
  readLibrary,
  recordTopic,
  textsFolder,
  UnknownTopicError,
  workingCopy,
  type Library,
  type Recorder,
} from "../index.ts";
import {
  explain,
  generated,
  generatedDish,
  generatedPack,
  generatedPrice,
  textPack,
} from "./builders.ts";
import {
  approvedOf,
  decided,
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

describe("the recording gate", () => {
  test("opens for a library in which everything is settled", () => {
    expect(gateProblems(complete)).toEqual([]);
  });

  test("names every undecided item", () => {
    expect(gateProblems(ready)).toEqual(ids.map((id) => `${id} is undecided.`));
    expect(gateProblems(decided(read(ready), "approve", ids.slice(1)))).toEqual([
      "stop-here is undecided.",
    ]);
  });

  test("an item the owner wants changed is still undecided", () => {
    expect(gateProblems(decided(complete, "change", ["joke"]))).toEqual(["joke is undecided."]);
  });

  test("names an item whose text changed after its approval", () => {
    const texts = new Map([["joke", generatedDish()]]);
    expect(gateProblems({ ...complete, texts })).toEqual([
      "joke changed after the owner approved it.",
    ]);
  });

  test.each(["hold", "cut"])(
    "skips an item the owner chose to %s, whatever else is wrong",
    (decision) => {
      const refused = read(ready, { refused: ["joke"] });
      const others = decided(
        refused,
        "approve",
        ids.filter((id) => id !== "joke"),
      );
      expect(gateProblems(decided(others, decision, ["joke"]))).toEqual([]);
    },
  );

  test("refuses a text the native speaker refused, even one approved before", () => {
    const [joke] = complete.nativeVerdicts.filter(({ id }) => id === "joke");
    if (joke === undefined) throw new TypeError("nobody read the dish");
    const no = { ...joke, marks: { ...joke.marks, thai: "no" as const } };
    const refused = { ...complete, nativeVerdicts: [...complete.nativeVerdicts, no] };
    expect(gateProblems(refused)).toEqual(["joke was refused by the native speaker."]);
  });

  test("refuses an unread rewrite of a text the native speaker refused", () => {
    const refused = read(ready, { refused: ["joke"] });
    const rewritten = { ...refused, texts: new Map([["joke", generatedDish()]]) };
    const { required, ...list } = rewritten.nativeList;
    const { joke: _joke, ...rest } = required;
    const unlisted = { ...rewritten, nativeList: { ...list, required: rest } };
    expect(gateProblems(decided(reviewed(unlisted)))).toContain(
      "joke is a rewrite of a text the native speaker refused, and is unread.",
    );
  });

  test("refuses an unread item of the native speaker's list", () => {
    const unread = decided(read(ready, { only: ids.slice(1) }));
    expect(gateProblems(unread)).toEqual([
      "stop-here must be read by the native speaker, and is unread.",
    ]);
  });

  test("refuses a list that lacks an item the code would put on it", () => {
    const { "stop-here": _dropped, ...required } = complete.nativeList.required;
    const shorter = { ...complete, nativeList: { ...complete.nativeList, required } };
    expect(gateProblems(shorter)).toEqual([
      "stop-here is missing from the native speaker's list. Run content:native.",
    ]);
  });

  test("refuses an approval of a text the blind reviewer has not read", () => {
    expect(gateProblems({ ...complete, reviews: {} })).toEqual(
      ids.map((id) => `${id} was not read by the blind reviewer.`),
    );
  });

  test("refuses an item that left the manifest", () => {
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

  test("refuses an approved text that no longer passes the checks", () => {
    const texts = new Map([["stop-here", generated({ line: explain("จอด=jɔ̀ɔt:l") })]]);
    expect(gateProblems({ ...complete, texts })).toEqual([
      "stop-here changed after the owner approved it.",
    ]);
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

  test("cannot be made while a step of a Build-up is undecided or changed after its approval", () => {
    const library = settled(withBuildUp());
    const { politely, ...others } = library.decisions;
    if (politely === undefined) throw new TypeError("nobody decided about the step");
    expect(gateProblems({ ...library, decisions: others })).toEqual(["politely is undecided."]);
    const decisions = { ...others, politely: { ...politely, textHash: "another-text" } };
    expect(gateProblems({ ...library, decisions })).toEqual([
      "politely changed after the owner approved it.",
    ]);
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

    await expect(recordTopic(root, "draft", recorder.create)).rejects.toMatchObject(refused);
    commit();
    await expect(recordTopic(root, "draft", recorder.create)).rejects.toMatchObject(refused);
    expect(recorder.built).toEqual([]);

    push();
    const { pack: recorded } = await recordTopic(root, "draft", recorder.create);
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
    await recordTopic(root, "draft", recorder.create);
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
    await expect(recordTopic(root, "draft", recorder.create)).rejects.toBeInstanceOf(
      LibraryFileError,
    );
    expect(recorder.built).toEqual([]);
  });

  test("an unknown Topic builds no recorder", async () => {
    const { root, commit, push } = await repository();
    await writeLibrary(root, complete);
    commit();
    push();
    const recorder = fakeRecorder();
    await expect(recordTopic(root, "taxi", recorder.create)).rejects.toBeInstanceOf(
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
    };
  }
});

async function writeLibrary(root: string, library: Library): Promise<void> {
  const files: Record<string, unknown> = {
    [libraryFiles.manifest]: library.manifest,
    [libraryFiles.reviews]: library.reviews,
    [libraryFiles.nativeList]: library.nativeList,
    [libraryFiles.nativeVerdicts]: library.nativeVerdicts,
    [libraryFiles.decisions]: library.decisions,
    [libraryFiles.spotChecks]: library.spotChecks,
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
