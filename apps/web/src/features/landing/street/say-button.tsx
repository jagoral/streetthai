import type { ReactNode } from "react";
import { cn } from "../../../lib/utils.ts";
import { SpokenLine, type SpokenLineProps } from "./spoken-line.tsx";
import type { StreetLine } from "./street-content.ts";
import { forWhom, streetWords, typeset } from "./street-words.ts";

export interface SayButtonProps extends Pick<
  SpokenLineProps,
  "id" | "said" | "breakAfterWordNumber"
> {
  line: StreetLine;
  onSay: (button: HTMLElement) => void;
  by?: string;
  children?: ReactNode;
  className?: string;
  isOut?: boolean;
  onChangeWord?: ((button: HTMLElement) => void) | undefined;
}

export function SayButton({
  id,
  line,
  said,
  onSay,
  by,
  children,
  className,
  isOut = false,
  breakAfterWordNumber,
  onChangeWord,
}: SayButtonProps) {
  const other = said.voice === "male" ? "female" : "male";
  return (
    <div className={cn("say", isOut && "is-out", className)}>
      <button
        type="button"
        className="say-it"
        aria-label={`Hear “${typeset(line.meaning)}”`}
        onClick={({ currentTarget }) => onSay(currentTarget)}
      />
      <English meaning={line.meaning} by={by}>
        {children}
      </English>
      <SpokenLine
        id={id}
        said={said}
        {...(breakAfterWordNumber === undefined ? {} : { breakAfterWordNumber })}
        overPolite={
          onChangeWord !== undefined && (
            <button
              type="button"
              className="change-word"
              aria-label={`Say the ${streetWords.politeWord} ${forWhom[other]}`}
              onClick={({ currentTarget }) => onChangeWord(currentTarget)}
            />
          )
        }
      />
    </div>
  );
}

interface EnglishProps {
  meaning: string;
  by?: string | undefined;
  children?: ReactNode;
}

export function English({ meaning, by, children }: EnglishProps) {
  return (
    <span className="english">
      <PlayMark />
      <span>
        {by !== undefined && (
          <>
            <b>{by}</b>&ensp;
          </>
        )}
        {typeset(meaning)}
      </span>
      {children}
    </span>
  );
}

export function PlayMark() {
  return (
    <svg viewBox="0 0 10 11" aria-hidden="true">
      <path d="M1 1.6C1 .7 2 .2 2.7 .7L8.600 4.700C9.200 5.100 9.200 5.900 8.600 6.300L2.700 10.300C2 10.800 1 10.300 1 9.400Z" />
    </svg>
  );
}
