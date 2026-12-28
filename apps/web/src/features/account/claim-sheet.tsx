import { asTitle } from "../../lib/as-title.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { answerClassName, QuestionSheet, type QuestionSheetProps } from "./question-sheet.tsx";

/** What somebody learned here while nobody was signed in. All are 0 when it was something else than phrases. */
export interface UnclaimedProgress {
  readonly opened: number;
  readonly saved: number;
  /** The ids of all of them. */
  readonly phrases: readonly string[];
  /** Somebody also removed a saved phrase here. A yes removes it from the account too. */
  readonly isAnythingRemoved?: boolean;
  /** Only the person who is asked is ever asked about it, because it may hold progress of theirs. */
  readonly isAskedOfThemAlone?: boolean;
}

export interface ClaimSheetProps extends Pick<QuestionSheetProps, "finalFocus"> {
  readonly open: boolean;
  readonly found: UnclaimedProgress;
  /** What a phrase means, by its id, to name the first ones. */
  readonly meaningOf: (id: string) => string | undefined;
  /** Why an answer could not be carried out. */
  readonly problem?: string | undefined;
  readonly isAnswering?: boolean;
  readonly onAnswer: (isTheirs: boolean) => void;
  /** Closes it without an answer. Only Settings has it, where somebody has opened the question. */
  readonly onClose?: (() => void) | undefined;
}

/**
 * "Are these phrases yours?". Only a yes adds something to the account: a wrong one would mix two people for good. At a
 * sign-in it must be answered, because nothing is sent before that.
 */
export function ClaimSheet({
  open,
  found,
  meaningOf,
  problem,
  isAnswering = false,
  onAnswer,
  onClose,
  finalFocus,
}: ClaimSheetProps) {
  const words = wordsFor(found, useIsDesktop() ? "device" : "phone", meaningOf);
  return (
    <QuestionSheet
      open={open}
      onClose={onClose}
      title={words.title}
      text={onClose === undefined ? `${words.text}${words.wayBack}` : words.text}
      finalFocus={finalFocus}
    >
      {problem !== undefined && (
        <p role="alert" className="pb-1 text-ui-md">
          {problem}
        </p>
      )}
      <button
        type="button"
        onClick={() => onAnswer(true)}
        aria-busy={isAnswering}
        className={answerClassName}
      >
        {words.yes}
      </button>
      <button type="button" onClick={() => onAnswer(false)} className={answerClassName}>
        {words.no}
      </button>
    </QuestionSheet>
  );
}

type DeviceWord = "phone" | "device";

/** It speaks of the phrases, not of a somebody, who would sound like a stranger on the phone. */
function wordsFor(
  { phrases, isAnythingRemoved, isAskedOfThemAlone }: UnclaimedProgress,
  device: DeviceWord,
  meaningOf: ClaimSheetProps["meaningOf"],
) {
  if (phrases.length === 0)
    return {
      title: "Is this progress yours?",
      text: `Something was learned or changed on this ${device}, and the app does not know by whom. If it was not you, your account stays as it was.`,
      wayBack: "",
      yes: "Yes, it was me",
      no: "No, it was not me",
    };
  const [ask, these, they, stay, was] = asksOf(phrases.length);
  const next = isAskedOfThemAlone ? "" : ", and the app asks the next person who signs in";
  const removed = isAnythingRemoved
    ? " If you say yes, what was removed here is removed from your account too."
    : "";
  const names = namesOf(
    phrases.flatMap((id) => meaningOf(id) ?? []),
    phrases.length,
  );
  return {
    title: ask,
    text: `${was} on this ${device}, and the app does not know by whom${names}. If ${these} not yours, ${stay} on this ${device}${next}.${removed}`,
    wayBack: ` You can still add ${they} later in Settings.`,
    yes: `Yes, add ${they} to my account`,
    no: `No, ${these} not mine`,
  };
}

const mostNames = 3;

/** The first phrases by name, and how many more there are. */
function namesOf(meanings: readonly string[], count: number): string {
  if (meanings.length === 0) return "";
  const named = meanings.slice(0, mostNames).map((meaning) => `“${asTitle(meaning)}”`);
  const more = count - named.length;
  if (more > 0) return `: ${named.join(", ")} and ${more} more`;
  const last = named.pop();
  return `: ${named.length === 0 ? last : `${named.join(", ")} and ${last}`}`;
}

function asksOf(count: number) {
  if (count === 1)
    return [
      "Is this phrase yours?",
      "it is",
      "it",
      "it stays",
      "This phrase was opened or saved",
    ] as const;
  return [
    "Are these phrases yours?",
    "they are",
    "them",
    "they stay",
    "These phrases were opened or saved",
  ] as const;
}
