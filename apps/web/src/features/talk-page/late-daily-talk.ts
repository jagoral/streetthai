import type { DailyTalk, DailyTalkOptions } from "./daily-talk.ts";

/** Gives the Daily Talk of this phone, the same one each time. Like `lazy`, it keeps a load that failed. */
export type LateDailyTalk = () => Promise<DailyTalk>;

/** The engine of the talks is code that no other page needs, so it loads with the first page that asks for it. */
export function createLateDailyTalk(options: DailyTalkOptions): LateDailyTalk {
  let opening: Promise<DailyTalk> | undefined;
  return () => {
    opening ??= import("./daily-talk.ts").then(({ createDailyTalk }) => createDailyTalk(options));
    return opening;
  };
}
