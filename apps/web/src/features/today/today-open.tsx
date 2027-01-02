import { useTalkSource } from "../talk-page/use-talk-source.ts";
import { TodayPage, type TodayPageProps } from "./today-page.tsx";

/** *Today* of the person who uses this browser. */
export function TodayOpen(props: Pick<TodayPageProps, "isSoundMissing" | "early">) {
  return <TodayPage {...useTalkSource()} {...props} />;
}
