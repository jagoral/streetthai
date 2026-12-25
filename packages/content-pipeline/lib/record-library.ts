import type { StudioPack } from "@streetthai/content";
import type { RecordingAdapters } from "./adapters.ts";
import { openSpendingBook } from "./spending-book.ts";
import { CreditMeter, estimatedCredits } from "./credit-meter.ts";
import { workingCopy } from "./library-source.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import { recordPack, type RecordedPack } from "./record-pack.ts";
import { packToRecord } from "./retake.ts";
import { openMain, RecordingRefusedError, type HeldItem } from "./recording-gate.ts";

/** Everything that can spend credits. It is built only after the gate has passed. */
export interface Recorder {
  readonly adapters: RecordingAdapters;
  readonly time: (pack: StudioPack) => Promise<StudioPack>;
}

export interface RecordedTopic extends RecordedPack {
  /** The items of the Topic that were not recorded, and why. */
  readonly held: readonly HeldItem[];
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
 * fits into the credits the owner allows.
 */
export async function recordTopic(
  root: string,
  { topicId, startedAt, earlierReports, only, retakes = [] }: RecordingRun,
  createRecorder: (meter: CreditMeter) => Promise<Recorder>,
): Promise<RecordedTopic> {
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
    const estimated = await estimatedCredits(
      await packToRecord(library, topicId, retakes),
      spent,
      earlierReports.map((report) => ({ ...report, takes: withoutClips(report.takes, retakes) })),
    );
    meter.check(`The Topic ${topicId}`, estimated);
    const { adapters, time } = await createRecorder(meter);
    const { pack, reports } = await recordPack(
      { library, topicId, maxAttempts: 3, earlierReports, retakes, ...(only && { only }) },
      adapters,
    );
    const timed = await time(pack);
    await adapters.save("pack.json", `${JSON.stringify(timed, null, 2)}\n`);
    return { pack: timed, reports, held, credits: { estimated, spent: meter.spent } };
  } finally {
    await book.close();
  }
}

function withoutClips(
  takes: EarlierReport["takes"],
  names: readonly string[],
): EarlierReport["takes"] {
  return Object.fromEntries(Object.entries(takes).filter(([name]) => !names.includes(name)));
}
