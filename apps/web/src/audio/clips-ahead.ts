import { answerOf, endOf, keyOf, type KeptClips, type KeptFile } from "./kept-clips.ts";

/** The clips that somebody will hear without a signal. */
export interface ClipsAhead {
  /** The addresses of all clips that are on the device. It never rejects. */
  addresses(): Promise<ReadonlySet<string>>;
  /**
   * These clips go last when the device needs room, also those that come later. Another list takes the place of this
   * one. It never rejects.
   */
  need(urls: readonly string[]): Promise<void>;
}

export function createClipsAhead(clips: Pick<KeptClips, "open" | "needed">): ClipsAhead {
  return {
    async addresses() {
      try {
        const files = (await clips.open()).transaction("files").objectStore("files");
        const urls = await answerOf(files.getAllKeys());
        return new Set(urls.filter((url) => typeof url === "string"));
      } catch {
        return new Set();
      }
    },
    async need(urls) {
      const now = new Set(urls.map(keyOf));
      clips.needed = now;
      try {
        const change = (await clips.open()).transaction("files", "readwrite");
        const done = endOf(change);
        const reading = change.objectStore("files").openCursor();
        reading.addEventListener("success", () => {
          const cursor = reading.result;
          if (cursor === null) return;
          const { isNeeded = false, ...file }: KeptFile = cursor.value;
          const isNow = now.has(file.url);
          if (isNow !== isNeeded) cursor.update({ ...file, ...(isNow && { isNeeded: true }) });
          cursor.continue();
        });
        await done;
      } catch {
        return;
      }
    },
  };
}
