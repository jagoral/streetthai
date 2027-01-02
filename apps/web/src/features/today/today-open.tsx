import { useSourceWith } from "../talk-page/use-talk-source.ts";
import { TodayPage, type TodayPageProps } from "./today-page.tsx";

export type TodayOpenProps = Pick<
  TodayPageProps,
  "dailyTalk" | "isSoundMissing" | "scene" | "drawn" | "early"
>;

/** *Today* of the person who uses this browser. */
export function TodayOpen(props: TodayOpenProps) {
  return <TodayPage {...useSourceWith(props.dailyTalk)} {...props} />;
}
