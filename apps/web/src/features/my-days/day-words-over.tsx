import { cn } from "../../lib/utils.ts";
import { longDate } from "../days/day-words.ts";
import type { DiaryDay } from "../days/diary-entry.ts";
import { answerClassName } from "./days-classes.ts";
import { startingLarge } from "./days-words.ts";

export interface DayWordsOverProps {
  day: DiaryDay;
  /** The page of a phone has its title here. On a laptop the list has it. */
  heading: "h1" | "h2";
  className?: string;
}

/** When a day was told, who asked what, and the answer in English. */
export function DayWordsOver({ day, heading: Heading, className }: DayWordsOverProps) {
  const { english, question, to } = day;
  return (
    <div>
      <p className="text-ui-note text-muted-foreground">{`Told on ${longDate(day.day)}`}</p>
      {question !== undefined && (
        <p className="pt-0.5 text-ui-lead text-balance text-muted-foreground">
          {`${startingLarge(to)}: “${question}”`}
        </p>
      )}
      <Heading tabIndex={-1} className={cn(answerClassName, "pt-1.5", className)}>
        {english}
      </Heading>
    </div>
  );
}
