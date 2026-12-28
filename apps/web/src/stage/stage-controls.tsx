import { politeWords, voices } from "@streetthai/content";
import type { KeyboardEvent, ReactNode } from "react";
import { useVoiced } from "../components/device-marks.tsx";
import { slowerRate } from "../components/slower-toggle.tsx";
import { SelectionPill } from "../components/selection-pill.tsx";
import { Toggle, toggleLook } from "../components/ui/toggle.tsx";
import { cn } from "../lib/utils.ts";
import { keepFocus } from "./stage-keys.ts";

export interface KeyHintProps {
  children: string;
}

/** The name of a key beside what it does. Screen readers skip it. */
export function KeyHint({ children }: KeyHintProps) {
  return (
    <kbd aria-hidden="true" className="key-hint">
      {children}
    </kbd>
  );
}

export interface StageChoiceProps<Option extends string> {
  label: string;
  options: readonly StageOption<Option>[];
  chosen: Option;
  onChoose: (option: Option) => void;
  /** Sets the options as Sound Spelling. */
  sound?: boolean;
  /** The HTML of the page already shows the right choice, so it is never hidden (`useVoiced`). */
  isRightInHtml?: boolean;
}

export interface StageOption<Option extends string> {
  readonly value: Option;
  readonly text: string;
  /** The key that chooses it on this screen. */
  readonly shortcut?: string;
}

/** A few choices side by side; the chosen one is a soft pill. One is always chosen. It is one stop for Tab, and the arrows move inside it. */
export function StageChoice<Option extends string>({
  label,
  options,
  chosen,
  onChoose,
  sound = false,
  isRightInHtml = false,
}: StageChoiceProps<Option>) {
  const voiced = useVoiced();
  return (
    <div
      role="group"
      {...(sound && !isRightInHtml && voiced)}
      aria-label={label}
      className="relative grid w-fit shrink-0 items-center rounded-lg auto-cols-fr grid-flow-col gap-0"
    >
      <SelectionPill
        current={options.findIndex(({ value }) => value === chosen)}
        count={options.length}
        className="bg-secondary"
      />
      {options.map(({ value, text, shortcut }) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === chosen}
          tabIndex={value === chosen ? 0 : -1}
          data-option={value === chosen ? undefined : ""}
          data-chosen-word={sound && value === chosen ? "" : undefined}
          aria-keyshortcuts={shortcut}
          onMouseDown={keepFocus}
          onKeyDown={moveFocus}
          onClick={() => {
            if (value !== chosen) onChoose(value);
          }}
          className={cn(
            toggleLook,
            "relative shrink-0 focus:z-10 focus-visible:z-10 h-11 min-w-17.5 @max-[200px]:min-w-14 rounded-full px-3.5 text-ui-md font-medium text-muted-foreground transition-colors duration-120 max-lg:transition-[scale,background-color,color] max-lg:ease-settle max-lg:active:scale-96 max-lg:motion-reduce:active:scale-100 hover:bg-transparent aria-pressed:bg-transparent aria-pressed:font-semibold aria-pressed:text-foreground",
            sound && "font-sound",
          )}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** The `options` of the learner's polite word. */
export const politeOptions = voices.map((value) => ({
  value,
  text: politeWords[value].syllable.soundSpelling,
}));

export interface StageSlowerProps {
  slower: boolean;
  onSlowerChange: (slower: boolean) => void;
}

/** Slower beside Play on a stage. It fills with ink while it is on. */
export function StageSlower({ slower, onSlowerChange }: StageSlowerProps) {
  return (
    <Toggle
      data-option="over-clip"
      pressed={slower}
      onPressedChange={onSlowerChange}
      onMouseDown={keepFocus}
      title={`${slowerRate}x`}
      className="h-13 shrink-0 gap-2 rounded-full forced-colors:outline-solid forced-colors:outline-1 forced-colors:focus-visible:outline-3 forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText] bg-card pr-4.5 pl-3.5 text-ui-md font-medium text-card-foreground transition-[scale,background-color,color] duration-120 ease-settle active:scale-96 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary aria-pressed:hover:text-primary-foreground motion-reduce:active:scale-100"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 6v6l3.5 2" />
      </svg>
      Slower
    </Toggle>
  );
}

export interface StagePlayerProps {
  /** Play, which is the ball. */
  play: ReactNode;
  /** Whether the name of the key shows only under Play, while a pointer or the keyboard is on it. */
  isCalm?: boolean;
  children?: ReactNode;
}

/** The bottom left of every stage: Play, the key that plays, and what stands beside them. */
export function StagePlayer({ play, isCalm = false, children }: StagePlayerProps) {
  return (
    <section aria-label="Player" className="flex shrink-0 items-center gap-3 snug:gap-4">
      {isCalm ? (
        <span className="group/play relative flex">
          {play}
          <span className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 pt-1 opacity-0 transition-opacity duration-120 ease-settle group-hover/play:opacity-100 group-has-focus-visible/play:opacity-100">
            <KeyHint>Space</KeyHint>
          </span>
        </span>
      ) : (
        <>
          {play}
          <KeyHint>Space</KeyHint>
        </>
      )}
      {children}
    </section>
  );
}

function moveFocus(event: KeyboardEvent<HTMLButtonElement>): void {
  const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (step === 0) return;
  event.preventDefault();
  const button = event.currentTarget;
  const all = [...(button.parentElement?.querySelectorAll("button") ?? [])];
  all.at((all.indexOf(button) + step) % all.length)?.focus();
}
