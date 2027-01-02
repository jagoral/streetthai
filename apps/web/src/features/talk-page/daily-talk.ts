import { createClipsAhead, type ClipsAhead } from "../../audio/clips-ahead.ts";
import type { KeptClips } from "../../audio/kept-clips.ts";
import {
  createTalkMemory,
  talkMemoryOfApp,
  type TalkMemory,
  type TalkMemoryOptions,
} from "../daily-talk/talk-memory.ts";
import { createFirstVisitStore, type FirstVisitStore } from "../first-visit/first-visit-store.ts";
import { createKeptScenes, type KeptScenes } from "../today/kept-scenes.ts";
import { createTalkLength, type TalkLength } from "../today/talk-length.ts";
import { createLearnNext } from "../lines/learn-next.ts";
import { createTalkStore, type TalkStore } from "./talk-store.ts";

/** Everything that the Daily Talk keeps and asks of the phone. The composition root makes one. */
export interface DailyTalk extends TalkMemory {
  readonly store: TalkStore;
  readonly firstVisit: FirstVisitStore;
  readonly length: TalkLength;
  readonly scenes: KeptScenes;
  /** The lines behind "Learn it next", the next one first, as they are now. Another tab can have changed them. */
  readonly learnNow: () => readonly string[];
  readonly clips: ClipsAhead;
  readonly signal: Signal;
}

/** Whether a recording can come from the network now. */
export interface Signal {
  isThere(): boolean;
  /** Calls `listener` when it comes and when it goes, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

export interface DailyTalkOptions extends TalkMemoryOptions {
  readonly clips: ClipsAhead;
  readonly signal?: Signal;
  readonly hearOtherTabs?: (hear: (key: string | null) => void) => void;
}

export interface AppTalkOptions extends Omit<DailyTalkOptions, "clips"> {
  readonly clips: Pick<KeptClips, "open" | "needed">;
}

export function createDailyTalk(
  { openStorage, clips, hearOtherTabs, signal = browserSignal, ...options }: DailyTalkOptions,
  memory: TalkMemory = createTalkMemory({ openStorage, ...options }),
): DailyTalk {
  const store = createTalkStore({ openStorage, ...(hearOtherTabs && { hearOtherTabs }) });
  const learnNext = createLearnNext(openStorage);
  const learnNow = () => {
    learnNext.refresh();
    return learnNext.read().ids;
  };
  return {
    ...memory,
    store,
    firstVisit: createFirstVisitStore({ openStorage, hearOtherTabs }),
    learnNow,
    scenes: createKeptScenes(openStorage),
    length: createTalkLength(options.openDeviceStorage),
    clips,
    signal,
  };
}

/** The Daily Talk of the app, which writes into what the other pages read. */
export function dailyTalkOfApp({ clips, ...options }: AppTalkOptions): DailyTalk {
  return createDailyTalk({ ...options, clips: createClipsAhead(clips) }, talkMemoryOfApp(options));
}

const browserSignal: Signal = {
  isThere: () => navigator.onLine,
  subscribe(listener) {
    const listening = new AbortController();
    const { signal } = listening;
    window.addEventListener("online", listener, { signal });
    window.addEventListener("offline", listener, { signal });
    return () => listening.abort();
  },
};
