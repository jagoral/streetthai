import type { StudioPack } from "@streetthai/content";
import type { RecordingAdapters } from "./adapters.ts";
import { openSpendingBook, readSpending } from "./spending-book.ts";
import { CreditMeter, creditsOf } from "./credit-meter.ts";
import { workingCopy } from "./library-source.ts";
import { readLibrary } from "./library.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import type { Spending } from "./parse/spending.ts";
import { recordPack, type RecordedPack } from "./record-pack.ts";
import { onlyItems, planRecording, type RecordingPlan } from "./recording-plan.ts";
import { packToRecord } from "./retake.ts";
import {
  ApprovedLibrary,
  openMain,
  RecordingRefusedError,
  type HeldItem,
} from "./recording-gate.ts";

/** Everything that can spend credits. It is built only after the gate has passed. */
export interface Recorder {
  readonly adapters: RecordingAdapters;
  readonly time: (pack: StudioPack) => Promise<StudioPack>;
}

export interface RecordedTopic extends RecordedPack {
  /** The items of the Topic that were not recorded, and why. */
  readonly held: readonly HeldItem[];
  /** The items that no longer fitted into the credits, only in a Topic that is recorded in order. */
  readonly later: RecordingPlan["later"];
  /** What this Topic was expected to cost, and what all runs together cost now. */
  readonly credits: { readonly estimated: number; readonly spent: number };
}

export interface RecordingRun {
  readonly topicId: string;
  /** When the run started, which names it in the count of credits. */
  readonly startedAt: string;
  /** Reports of earlier runs that are not published yet. Their good clips cost nothing again. */
  readonly earlierReports: readonly EarlierReport[];
  /** Records only these items, for a sample to listen to. */
  readonly only?: readonly string[];
  /** Records exactly these published clips again, by clip name, and nothing else. */
  readonly retakes?: readonly string[];
}

/**
 * Records the approved items of one Topic as `main` at the origin has them, and leaves out the held
 * ones. `createRecorder` is not called before the gate has passed, something is approved, and the Topic
 * fits into the credits the owner allows. Of a Topic that is recorded in order, only as many items as fit are
 * recorded.
 */
export async function recordTopic(
  root: string,
  recordingRun: RecordingRun,
  createRecorder: (meter: CreditMeter) => Promise<Recorder>,
): Promise<RecordedTopic> {
  const { topicId, startedAt, earlierReports, retakes = [] } = recordingRun;
  const { library, main } = await openMain(root);
  const { id: wanted } = library.topic(topicId);
  const held = library.held.filter((item) => item.topicId === wanted);
  if (!library.hasApproved(topicId)) {
    throw new RecordingRefusedError([
      `${topicId} has no approved item.`,
      ...held.map(({ id, reasons }) => `${id}: ${reasons.join(" ")}`),
    ]);
  }
  const run = `${topicId} ${startedAt}`;
  const book = await openSpendingBook(root, run, [main, workingCopy(root)]);
  try {
    const { spent } = book;
    const meter = new CreditMeter(spent, run, book.save);
    const { ids, later, estimated } = await planOf(library, recordingRun, spent);
    meter.check(`The Topic ${topicId}`, estimated);
    const { adapters, time } = await createRecorder(meter);
    const { pack, reports } = await recordPack(
      { library, topicId, maxAttempts: 3, earlierReports, retakes, only: ids },
      adapters,
    );
    const timed = await time(pack);
    await adapters.save("pack.json", `${JSON.stringify(timed, null, 2)}\n`);
    return { pack: timed, reports, held, later, credits: { estimated, spent: meter.spent } };
  } finally {
    await book.close();
  }
}

/**
 * What a run would record and cost, from the library and the count of credits as this checkout has them. It
 * sends nothing and needs no key.
 */
export async function estimateTopic(
  root: string,
  run: Omit<RecordingRun, "startedAt">,
): Promise<RecordingPlan & Pick<RecordedTopic, "held" | "credits">> {
  const here = workingCopy(root);
  const library = ApprovedLibrary.open(await readLibrary(here));
  const spent = await readSpending(root, [here]);
  const plan = await planOf(library, run, spent);
  const held = library.held.filter(({ topicId }) => topicId === run.topicId);
  return { ...plan, held, credits: { estimated: plan.estimated, spent: creditsOf(spent) } };
}

/** Whoever names items or clips wants exactly those, so nothing of them is left for later. */
async function planOf(
  library: ApprovedLibrary,
  { topicId, earlierReports, only, retakes = [] }: Omit<RecordingRun, "startedAt">,
  spent: Spending,
): Promise<RecordingPlan> {
  const isNamed = only !== undefined || retakes.length > 0;
  return planRecording({
    pack: onlyItems(await packToRecord(library, topicId, retakes), only),
    spent,
    earlierReports: earlierReports.map((report) => ({
      ...report,
      takes: withoutClips(report.takes, retakes),
    })),
    inOrder: library.topic(topicId).recordsInOrder === true && !isNamed,
  });
}

function withoutClips(
  takes: EarlierReport["takes"],
  names: readonly string[],
): EarlierReport["takes"] {
  return Object.fromEntries(Object.entries(takes).filter(([name]) => !names.includes(name)));
}
