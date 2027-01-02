import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { RouterContext } from "../../routes/__root.tsx";
import { createLineMemory, type LineMemory } from "../daily-talk/line-memory.ts";
import { createTalkSwitches, type TalkSwitches } from "../daily-talk/talk-switches.ts";
import { useTalkVoice, type TalkVoice } from "../daily-talk/talk-voice.ts";
import { createTalksDone, type TalksDone } from "../daily-talk/talks-done.ts";
import { createDiary, type Diary, type DiaryNow } from "../days/diary.ts";
import { createOpenedDays, type OpenedDaysStore } from "../days/opened-days.ts";
import { createDaysNews, type DaysNews } from "./days-news.ts";
import { browserPhone, type DaysPhone } from "./days-phone.ts";

/** Everything that *My days* keeps and reads. */
export interface MyDays {
  readonly diary: Diary;
  readonly memory: LineMemory;
  readonly talksDone: Pick<TalksDone, "talksHeld">;
  readonly switches: TalkSwitches;
  readonly openedDays: OpenedDaysStore;
  readonly news: DaysNews;
  /** The ids of the months and years that somebody opened, for the way back to the list. In memory only. */
  opened: ReadonlySet<string>;
}

/** The stores of *My days*, made when the first page asks for them. The app has one of each. */
export function useMyDays(): MyDays {
  return myDaysOf(useRouteContext({ from: "__root__" }));
}

/** The diary, or `undefined` until the browser has taken the page over. */
export function useDiary(): DiaryNow | undefined {
  const { diary } = useMyDays();
  useEffect(() => {
    const listening = new AbortController();
    const { signal } = listening;
    for (const moment of ["storage", "pageshow", "focus"]) {
      window.addEventListener(moment, diary.refresh, { signal });
    }
    return () => listening.abort();
  }, [diary]);
  return useSyncExternalStore<DiaryNow | undefined>(diary.subscribe, diary.read, nobodys);
}

export function useDaysPhone(): DaysPhone {
  return useRouteContext({ from: "__root__" }).daysPhone ?? browserPhone;
}

/**
 * How a day is heard. "Sound off" is for the people of a talk, who speak by themselves. Here every line sounds only after
 * a tap, so it does.
 */
export function useDaysVoice(): TalkVoice {
  const { audio } = useRouteContext({ from: "__root__" });
  const voice = useTalkVoice(audio, useMyDays().switches, useDaysPhone().clock);
  return useMemo(() => ({ ...voice, isOff: false }), [voice]);
}

const all = new WeakMap<RouterContext["openStorage"], MyDays>();

function myDaysOf({ openStorage, clock, metDays }: RouterContext): MyDays {
  const known = all.get(openStorage);
  if (known !== undefined) return known;
  const diary = createDiary(openStorage, clock);
  const made: MyDays = {
    diary,
    memory: createLineMemory(openStorage, {
      read: metDays.read,
      daysAway: metDays.daysAway,
      today: diary.today,
    }),
    talksDone: createTalksDone(openStorage),
    switches: createTalkSwitches(() => window.localStorage),
    openedDays: createOpenedDays(openStorage),
    news: createDaysNews(),
    opened: new Set(),
  };
  all.set(openStorage, made);
  return made;
}

function nobodys(): undefined {
  return undefined;
}
