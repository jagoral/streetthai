import type { StudioPack } from "@streetthai/content";
import type { RecordingAdapters } from "./adapters.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import { recordPack, type RecordedPack } from "./record-pack.ts";
import { approvedOnMain } from "./recording-gate.ts";

/** Everything that can spend credits. It is built only after the gate has passed. */
export interface Recorder {
  readonly adapters: RecordingAdapters;
  readonly time: (pack: StudioPack) => Promise<StudioPack>;
  readonly earlierReports: readonly EarlierReport[];
}

/**
 * Records one Topic of the library as `main` at the origin has it. The whole library must be settled
 * first, not only this Topic, and `createRecorder` is not called until it is.
 */
export async function recordTopic(
  root: string,
  topicId: string,
  createRecorder: () => Promise<Recorder>,
): Promise<RecordedPack> {
  const library = await approvedOnMain(root);
  library.topic(topicId);
  const { adapters, time, earlierReports } = await createRecorder();
  const { pack, reports } = await recordPack(
    { library, topicId, maxAttempts: 3, earlierReports },
    adapters,
  );
  const timed = await time(pack);
  await adapters.save("pack.json", `${JSON.stringify(timed, null, 2)}\n`);
  return { pack: timed, reports };
}
