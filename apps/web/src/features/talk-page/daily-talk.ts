import type { KeptClips } from "../../audio/kept-clips.ts";
import {
  createTalkMemory,
  talkMemoryOfApp,
  type TalkMemory,
  type TalkMemoryOptions,
} from "../daily-talk/talk-memory.ts";
import { createTalkLength, type TalkLength } from "../today/talk-length.ts";
import { createTalkStore, type TalkStore } from "./talk-store.ts";

/** Everything that the Daily Talk keeps and asks of the phone. The composition root makes one. */
export interface DailyTalk extends TalkMemory {
  readonly store: TalkStore;
  readonly length: TalkLength;
  readonly clips: Pick<KeptClips, "addresses" | "need">;
  readonly signal: Signal;
}

/** Whether a recording can come from the network now. */
export interface Signal {
  isThere(): boolean;
  /** Calls `listener` when it comes and when it goes, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

export interface DailyTalkOptions extends TalkMemoryOptions {
  readonly clips: Pick<KeptClips, "addresses" | "need">;
  readonly signal?: Signal;
  readonly hearOtherTabs?: (hear: (key: string | null) => void) => void;
}

export function createDailyTalk(
  { openStorage, clips, hearOtherTabs, signal = browserSignal, ...options }: DailyTalkOptions,
  memory: TalkMemory = createTalkMemory({ openStorage, ...options }),
): DailyTalk {
  const store = createTalkStore({ openStorage, ...(hearOtherTabs && { hearOtherTabs }) });
  return { ...memory, store, length: createTalkLength(options.openDeviceStorage), clips, signal };
}

/** The Daily Talk of the app, which writes into what the other pages read. */
export function dailyTalkOfApp(options: DailyTalkOptions): DailyTalk {
  return createDailyTalk(options, talkMemoryOfApp(options));
}

export const browserSignal: Signal = {
  isThere: () => navigator.onLine,
  subscribe(listener) {
    const listening = new AbortController();
    const { signal } = listening;
    window.addEventListener("online", listener, { signal });
    window.addEventListener("offline", listener, { signal });
    return () => listening.abort();
  },
};
