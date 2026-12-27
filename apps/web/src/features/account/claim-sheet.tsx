import { useIsDesktop } from "../../stage/stage-window.ts";
import { answerClassName, QuestionSheet, type QuestionSheetProps } from "./question-sheet.tsx";

/**
 * What somebody learned in this browser while nobody was signed in. Enough to know it again, and no name. Both are 0
 * only when something else was learned among the progress of the person who is asked.
 */
export interface UnclaimedProgress {
  readonly opened: number;
  readonly saved: number;
}

export interface ClaimSheetProps extends Pick<QuestionSheetProps, "finalFocus"> {
  readonly open: boolean;
  readonly found: UnclaimedProgress;
  /** Whether it lies among the progress of the person who is asked, and may be theirs or of a guest. */
  readonly isAmongOwn?: boolean;
  /** Whether it was opened from Settings. Everywhere else it says that Settings has it too. */
  readonly isInSettings?: boolean;
  /** Whether a yes could not be carried out. */
  readonly hasFailed?: boolean;
  readonly isAdding?: boolean;
  readonly onAnswer: (isTheirs: boolean) => void;
  /** Closed without an answer: nothing is added. */
  readonly onLater: () => void;
}

/** "Are these phrases yours?". Only a yes adds something to the account: a wrong one would mix two people for good. */
export function ClaimSheet({
  open,
  found,
  isAmongOwn = false,
  isInSettings = false,
  hasFailed = false,
  isAdding = false,
  onAnswer,
  onLater,
  finalFocus,
}: ClaimSheetProps) {
  const isDesktop = useIsDesktop();
  const words = wordsFor(found, isAmongOwn, isDesktop ? "device" : "phone");
  return (
    <QuestionSheet
      open={open}
      onClose={onLater}
      title={words.title}
      text={isInSettings ? words.text : `${words.text} ${canWait}`}
      finalFocus={finalFocus}
    >
      {hasFailed && (
        <p role="alert" className="pb-1 text-ui-md">
          Nothing was changed. Please try again.
        </p>
      )}
      <button
        type="button"
        onClick={() => onAnswer(true)}
        aria-busy={isAdding}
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

const canWait = "You can also answer later in Settings.";

/** It speaks of the phrases, not of a somebody, who would sound like a stranger on the phone. */
function wordsFor(
  { opened, saved }: UnclaimedProgress,
  isAmongOwn: boolean,
  device: "phone" | "device",
) {
  const [ask, these, they, stay] = asksOf(Math.max(opened, saved));
  const done = whatWasDone(opened, saved);
  return {
    title: ask,
    text: isAmongOwn
      ? `${done} on this ${device}, maybe while you were not signed in. Until you answer, nothing from this ${device} is added to your account. If ${these} not yours, ${stay} on this ${device}, unseen.`
      : `${done} on this ${device} without an account. Until you say yes, nothing is added to your account. If ${these} not yours, ${stay} on this ${device}, and the owner can sign in here and add ${they}.`,
    yes: `Yes, add ${they} to my account`,
    no: `No, ${these} not mine`,
  };
}

function asksOf(count: number) {
  if (count === 0) return ["Is this progress yours?", "it is", "it", "it stays"] as const;
  if (count === 1) return ["Is this phrase yours?", "it is", "it", "it stays"] as const;
  return ["Are these phrases yours?", "they are", "them", "they stay"] as const;
}

function whatWasDone(opened: number, saved: number): string {
  if (opened === 0 && saved === 0) return "Something was learned";
  if (opened === 1 && saved === 1) return "1 phrase was opened and saved";
  if (opened === 0) return `${phrases(saved)} saved`;
  if (saved === 0) return `${phrases(opened)} opened`;
  return `${phrases(opened)} opened and ${saved} ${saved === 1 ? "was" : "were"} saved`;
}

function phrases(count: number): string {
  return count === 1 ? "1 phrase was" : `${count} phrases were`;
}
