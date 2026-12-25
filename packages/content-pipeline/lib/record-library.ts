import type { StudioPack } from "@streetthai/content";
import type { RecordingAdapters } from "./adapters.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import { recordPack, type RecordedPack } from "./record-pack.ts";
import { approvedOnMain, RecordingRefusedError, type HeldItem } from "./recording-gate.ts";

/** Everything that can spend credits. It is built only after the gate has passed. */
export interface Recorder {
  readonly adapters: RecordingAdapters;
  readonly time: (pack: StudioPack) => Promise<StudioPack>;
  readonly earlierReports: readonly EarlierReport[];
}

export interface RecordedTopic extends RecordedPack {
  /** The items of the Topic that were not recorded, and why. */
  readonly held: readonly HeldItem[];
}

/**
 * Records the approved items of one Topic as `main` at the origin has them, and leaves out the held
 * ones. `createRecorder` is not called before the gate has passed and something is approved.
 */
export async function recordTopic(
  root: string,
  topicId: string,
  createRecorder: () => Promise<Recorder>,
): Promise<RecordedTopic> {
  const library = await approvedOnMain(root);
  const { id: wanted } = library.topic(topicId);
  const held = library.held.filter((item) => item.topicId === wanted);
  if (!library.hasApproved(topicId)) {
    throw new RecordingRefusedError([
      `${topicId} has no approved item.`,
      ...held.map(({ id, reasons }) => `${id}: ${reasons.join(" ")}`),
    ]);
  }
  const { adapters, time, earlierReports } = await createRecorder();
  const { pack, reports } = await recordPack(
    { library, topicId, maxAttempts: 3, earlierReports },
    adapters,
  );
  const timed = await time(pack);
  await adapters.save("pack.json", `${JSON.stringify(timed, null, 2)}\n`);
  return { pack: timed, reports, held };
}
