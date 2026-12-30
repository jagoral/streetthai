import type { Voice } from "@streetthai/content";
import { cn } from "../../../lib/utils.ts";
import { SpokenLine, type SpokenLineProps } from "./spoken-line.tsx";
import type { SaidLine, StreetLine } from "./street-content.ts";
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
  onChangeWord?: ((button: HTMLElement, voice: Voice) => void) | undefined;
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
          onChangeWord !== undefined && <ChangeWord said={said} onChange={onChangeWord} />
        }
      />
    </div>
  );
}

interface ChangeWordProps {
  said: SaidLine;
  onChange: NonNullable<SayButtonProps["onChangeWord"]>;
}

/** Lies over the polite word. A tap says the line with the one of the other voice. */
export function ChangeWord({ said, onChange }: ChangeWordProps) {
  const other = said.voice === "male" ? "female" : "male";
  return (
    <button
      type="button"
      className="change-word"
      aria-label={`Say the ${streetWords.politeWord} ${forWhom[other]}`}
      onClick={({ currentTarget }) => onChange(currentTarget, other)}
    />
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
