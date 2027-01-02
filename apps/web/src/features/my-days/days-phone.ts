import {
  browserFreeSpace,
  createKeptClips,
  soundAddress,
  type KeptClips,
} from "../../audio/kept-clips.ts";
import { browserClock, type TalkClock } from "../daily-talk/talk-clock.ts";

/** What *My days* asks of the phone. */
export interface DaysPhone {
  readonly clock: TalkClock;
  /** Whether a recording can sound now: it is on the phone, or there is a signal. */
  canPlay(url: string): Promise<boolean>;
  /** A recording for the copy, from the phone or else from the network, or `undefined` when neither has it. */
  loadClip(url: string): Promise<Blob | undefined>;
  /**
   * Hands a file to the share sheet of a phone, and saves it on a laptop. Call it in a tap. It answers `false` when
   * somebody closed the sheet.
   */
  keep(file: File): Promise<boolean>;
}

export const browserPhone: DaysPhone = {
  clock: browserClock,
  canPlay: async (url) => navigator.onLine || (await keptClips().find(url)) !== undefined,
  async loadClip(url) {
    const kept = await keptClips().find(url);
    if (kept !== undefined) return kept;
    const response = await fetch(url);
    return response.ok ? response.blob() : undefined;
  },
  async keep(file) {
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return true;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return false;
      }
    }
    save(file);
    return true;
  },
};

let opened: KeptClips | undefined;

/** The recordings that the player keeps, read beside it. */
function keptClips(): KeptClips {
  opened ??= createKeptClips({
    address: soundAddress,
    limit: 20_000_000,
    patience: () => new Promise((resolve) => setTimeout(resolve, 300)),
    freeSpace: browserFreeSpace,
  });
  return opened;
}

function save(file: File): void {
  const address = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = address;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
