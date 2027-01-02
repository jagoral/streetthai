import { useTalkSource } from "../talk-page/use-talk-source.ts";
import { TodayPage, type TodayPageProps } from "./today-page.tsx";

/** *Today* of the person who uses this browser. */
export function TodayOpen({ isSoundMissing }: Pick<TodayPageProps, "isSoundMissing">) {
  return <TodayPage {...useTalkSource()} isSoundMissing={isSoundMissing} />;
}
