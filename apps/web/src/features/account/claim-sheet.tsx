import { asTitle } from "../../lib/as-title.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import {
  answerClassName,
  otherAnswerClassName,
  QuestionSheet,
  type QuestionSheetProps,
} from "./question-sheet.tsx";

/** What somebody learned here while nobody was signed in. All are 0 when it was something else than phrases. */
export interface UnclaimedProgress {
  readonly opened: number;
  readonly saved: number;
  /** The ids of all of them. */
  readonly phrases: readonly string[];
  /** Somebody also removed a saved phrase here. A yes removes it from the account too. */
  readonly isAnythingRemoved?: boolean;
  /** Somebody also entered or told something about themselves here, or left a talk, and a yes shows it to this person. */
  readonly hasNameToo?: boolean;
  /** Only a name, a country, a work, a told day or a talk is here. It stays on this device, whatever the answer is. */
  readonly isOnlyAboutThem?: boolean;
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
 * "Are these phrases yours?". A yes to phrases adds nothing yet: `ConfirmSheet` comes first, because a wrong one would mix
 * two people for good. At a sign-in it must be answered, because nothing is sent before that.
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
      text={
        <>
          {words.text}
          {words.afterNo !== "" && (
            <span className="mt-3 block">
              {`${words.afterNo}${onClose === undefined ? words.wayBack : words.wayBackHere}`}
            </span>
          )}
        </>
      }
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
        className={otherAnswerClassName}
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

/**
 * It speaks of the phrases, not of a somebody, who would sound like a stranger on the phone. First what was found, and
 * then what a no does. What a yes does stands where it is carried out.
 */
function wordsFor(
  { phrases, saved, isAskedOfThemAlone, isOnlyAboutThem }: UnclaimedProgress,
  device: DeviceWord,
  meaningOf: ClaimSheetProps["meaningOf"],
) {
  if (isOnlyAboutThem)
    return {
      title: "Was this you?",
      text: `Somebody has entered a name, a country or their work on this ${device}, has told something about their day, or has begun a talk. If it was you, the app goes on using it here. It is not sent to your account.`,
      afterNo: `If you say no, the app hides it for good and shows it to nobody. You can enter your own.`,
      wayBack: "",
      wayBackHere: "",
      yes: "Yes, it was me",
      no: "No, it was not me",
    };
  if (phrases.length === 0)
    return {
      title: "Is this progress yours?",
      text: `Something was learned or changed on this ${device}, and the app does not know by whom.${checkFirst}`,
      afterNo: "If you say no, your account stays as it was.",
      wayBack: "",
      wayBackHere: "",
      yes: "Yes, it was me",
      no: "No, it was not me",
    };
  const [ask, these, them, stay] = asksOf(phrases.length);
  const next = isAskedOfThemAlone ? "" : ", and the app asks the next person who signs in";
  return {
    title: ask,
    text: `${whatWasDone(phrases, saved, device, meaningOf)} The app does not know by whom.${checkFirst}`,
    afterNo: `If you say no, ${stay} hidden on this ${device}${next}.`,
    wayBack: ` You can still add ${them} later in Settings.`,
    wayBackHere: ` You can still add ${them} here later.`,
    yes: `Yes, ${these} mine`,
    no: `No, ${these} not mine`,
  };
}

/**
 * Whoever only passed a phrase on the way to another one does not remember it, so it says which ones were saved. Those
 * come first in `phrases`.
 */
function whatWasDone(
  phrases: readonly string[],
  saved: number,
  device: DeviceWord,
  meaningOf: ClaimSheetProps["meaningOf"],
): string {
  const kept = phrases.slice(0, saved);
  const passed = phrases.slice(saved);
  if (kept.length === 0) return `${subjectOf(passed, meaningOf)} opened on this ${device}.`;
  const first = `${subjectOf(kept, meaningOf)} saved on this ${device}`;
  if (passed.length === 0) return `${first}.`;
  const names = namesOf(passed, meaningOf);
  const others = passed.length === 1 ? "1 other phrase was" : `${passed.length} others were`;
  return `${first}, and ${others} only opened${names === "" ? "" : `: ${names}`}.`;
}

function subjectOf(phrases: readonly string[], meaningOf: ClaimSheetProps["meaningOf"]): string {
  const names = namesOf(phrases, meaningOf);
  const verb = phrases.length === 1 ? "was" : "were";
  return `${names || (phrases.length === 1 ? "1 phrase" : `${phrases.length} phrases`)} ${verb}`;
}

/** A yes is only the first of two steps. */
const checkFirst = " If you say yes, you can check it once more before anything is added.";

const mostNames = 3;

/** The first phrases by name, and how many more there are. Empty when no name is known. */
export function namesOf(
  phrases: readonly string[],
  meaningOf: ClaimSheetProps["meaningOf"],
): string {
  const meanings = phrases.flatMap((id) => meaningOf(id) ?? []);
  if (meanings.length === 0) return "";
  const named = meanings.slice(0, mostNames).map((meaning) => `“${asTitle(meaning)}”`);
  const more = phrases.length - named.length;
  if (more > 0) return `${named.join(", ")} and ${more} more`;
  const last = named.pop();
  return named.length === 0 ? (last ?? "") : `${named.join(", ")} and ${last}`;
}

function asksOf(count: number) {
  if (count === 1) return ["Is this phrase yours?", "it is", "it", "it stays"] as const;
  return ["Are these phrases yours?", "they are", "them", "they stay"] as const;
}
