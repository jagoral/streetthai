import { useIsDesktop } from "../../stage/stage-window.ts";
import { answerClassName, QuestionSheet, type QuestionSheetProps } from "./question-sheet.tsx";

/**
 * What somebody learned in this browser while nobody was signed in. Enough to know it again, and no name. At
 * least one of the two is not 0, because there is nothing to ask about otherwise.
 */
export interface UnclaimedProgress {
  readonly opened: number;
  readonly saved: number;
}

export interface ClaimSheetProps extends Pick<QuestionSheetProps, "finalFocus"> {
  readonly open: boolean;
  readonly found: UnclaimedProgress;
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
  isInSettings = false,
  hasFailed = false,
  isAdding = false,
  onAnswer,
  onLater,
  finalFocus,
}: ClaimSheetProps) {
  const isDesktop = useIsDesktop();
  const words = wordsFor(found, isDesktop ? "device" : "phone");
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
          Nothing was added. Please try again.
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

const canWait = "You can change this later in Settings.";

/** It speaks of the phrases, not of a somebody, who would sound like a stranger on the phone. */
function wordsFor({ opened, saved }: UnclaimedProgress, device: "phone" | "device") {
  const isOne = Math.max(opened, saved) === 1;
  const done = [
    ...(opened > 0 ? [`${phrases(opened)} opened`] : []),
    ...(saved > 0 ? [`${opened > 0 ? were(saved) : phrases(saved)} saved`] : []),
  ].join(" and ");
  const [ask, these, they, stay] = isOne
    ? ["Is this phrase yours?", "it is", "it", "it stays"]
    : ["Are these phrases yours?", "they are", "them", "they stay"];
  return {
    title: ask,
    text: `On this ${device}, ${done} without an account. If ${these} yours, you can add ${they} to your account. If not, ${stay} on this ${device}, and nothing is added to your account.`,
    yes: `Yes, add ${they} to my account`,
    no: `No, ${these} not mine`,
  };
}

function phrases(count: number): string {
  return count === 1 ? "1 phrase was" : `${count} phrases were`;
}

function were(count: number): string {
  return count === 1 ? "1 was" : `${count} were`;
}
