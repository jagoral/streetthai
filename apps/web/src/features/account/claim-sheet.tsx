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
  /** Somebody also entered a name, a country or a work here, and a yes shows it to this person. */
  readonly hasNameToo?: boolean;
  /** Only a name, a country, a work or a talk at the drinks stall is here. It stays on this device, whatever the answer is. */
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

/**
 * It speaks of the phrases, not of a somebody, who would sound like a stranger on the phone. First what was found and what a
 * yes does, and then what a no does.
 */
function wordsFor(
  {
    phrases,
    isAnythingRemoved,
    isAskedOfThemAlone,
    isOnlyAboutThem,
    hasNameToo,
  }: UnclaimedProgress,
  device: DeviceWord,
  meaningOf: ClaimSheetProps["meaningOf"],
) {
  if (isOnlyAboutThem)
    return {
      title: "Was this you?",
      text: `Somebody has entered a name, a country or their work on this ${device}, or has talked at the drinks stall. If it was you, the app goes on using it here. It is not sent to your account.`,
      afterNo: "If you say no, you start without it, and the app shows it to nobody.",
      wayBack: "",
      wayBackHere: "",
      yes: "Yes, it was me",
      no: "No, it was not me",
    };
  const removed = [
    isAnythingRemoved
      ? " If you say yes, what was removed here is removed from your account too."
      : "",
    hasNameToo
      ? ` If you say yes, the app also uses the name, the country or the work that was entered on this ${device}.`
      : "",
  ].join("");
  if (phrases.length === 0)
    return {
      title: "Is this progress yours?",
      text: `Something was learned or changed on this ${device}, and the app does not know by whom.${removed}${noWayBack}`,
      afterNo: "If you say no, your account stays as it was.",
      wayBack: "",
      wayBackHere: "",
      yes: "Yes, it was me",
      no: "No, it was not me",
    };
  const [ask, these, them, stay, was] = asksOf(phrases.length);
  const next = isAskedOfThemAlone ? "" : ", and the app asks the next person who signs in";
  const names = namesOf(
    phrases.flatMap((id) => meaningOf(id) ?? []),
    phrases.length,
  );
  return {
    title: ask,
    text: `${was} on this ${device}, and the app does not know by whom${names}.${removed}${noWayBack}`,
    afterNo: `If you say no, ${stay} on this ${device}${next}.`,
    wayBack: ` You can still add ${them} later in Settings.`,
    wayBackHere: ` You can still add ${them} here later.`,
    yes: `Yes, add ${them} to my account`,
    no: `No, ${these} not mine`,
  };
}

/** Said before the tap, because what is added mixes with everything else in the account. */
const noWayBack = " A yes cannot be undone.";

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
