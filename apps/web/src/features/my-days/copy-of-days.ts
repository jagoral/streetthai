import { voices, type ContentCatalog, type Voice } from "@streetthai/content";
import type { DiaryEntry } from "../days/diary-entry.ts";
import type { DiaryCopy } from "../days/make-copy.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import type { DaysPhone } from "./days-phone.ts";

export interface DaysToCopy {
  readonly entries: readonly DiaryEntry[];
  readonly today: LocalDay;
  readonly now: Date;
  readonly voice: Voice;
  readonly content: Pick<ContentCatalog, "loadTalkLines">;
  readonly phone: Pick<DaysPhone, "loadClip">;
}

/** Makes the copy of the whole diary, with everything that it needs loaded now. */
export async function copyOfDays({ content, phone, ...rest }: DaysToCopy): Promise<DiaryCopy> {
  const ids = [...new Set(rest.entries.flatMap(linesOfEntry))];
  const [{ makeCopy }, { dayPictureColours, loadDayPicture }, lines] = await Promise.all([
    import("../days/make-copy.ts"),
    import("../days/day-pictures.ts"),
    content.loadTalkLines(ids),
  ]);
  return makeCopy({
    ...rest,
    lineOf: (id, voice) => [voice, ...voices].flatMap((one) => lines.find(id, one) ?? [])[0],
    loadPicture: loadDayPicture,
    pictureColours: dayPictureColours,
    loadClip: phone.loadClip,
  });
}

/** The ids of the lines that an entry can say. */
export function linesOfEntry(entry: DiaryEntry): readonly string[] {
  if (entry.kind === "talk") return [];
  if (entry.kind === "real") return [entry.line];
  return [entry.line ?? [], entry.more?.line ?? []].flat();
}
