import { cn } from "../../../lib/utils.ts";
import { SpokenLine, type SpokenLineProps } from "./spoken-line.tsx";
import type { StreetLine } from "./street-content.ts";
import { forWhom, streetWords, typeset } from "./street-words.ts";
import { Unbroken } from "./unbroken.tsx";

export interface SayButtonProps extends Pick<
  SpokenLineProps,
  "id" | "said" | "breakAfterWordNumber"
> {
  line: StreetLine;
  onSay: (button: HTMLElement) => void;
  by?: string;
  label?: string;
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
  label,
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
        onClick={({ currentTarget, detail }) => detail < 2 && onSay(currentTarget)}
      />
      <English meaning={line.meaning} by={by} label={label} />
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
  label?: string | undefined;
}

export function English({ meaning, by, label }: EnglishProps) {
  return (
    <span className="english">
      {label === undefined ? (
        <PlayDisc />
      ) : (
        <span className="hear-it">
          <PlayDisc />
          {label}
        </span>
      )}
      <span className="meaning">
        {by !== undefined && (
          <>
            <b>{by}</b>&ensp;
          </>
        )}
        <Unbroken text={typeset(meaning)} />
      </span>
    </span>
  );
}

export function PlayDisc() {
  return (
    <span className="disc" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path className="play-glyph" d="M8 5.5v13l10.5-6.5z" />
        <rect className="stop-glyph" x="7" y="7" width="10" height="10" rx="2" />
      </svg>
    </span>
  );
}
