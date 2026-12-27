import { asTitle } from "../../lib/as-title.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { answerClassName, QuestionSheet, type QuestionSheetProps } from "./question-sheet.tsx";

/**
 * What somebody learned in this browser while nobody was signed in. Enough to know it again, and no name. Both are 0
 * only when something else was learned among the progress of the person who is asked.
 */
export interface UnclaimedProgress {
  readonly opened: number;
  readonly saved: number;
  /** Their ids, when they are among the progress of the person who is asked, who sees them on the screen anyway. */
  readonly phrases?: readonly string[];
}

export interface ClaimSheetProps extends Pick<QuestionSheetProps, "finalFocus"> {
  readonly open: boolean;
  readonly found: UnclaimedProgress;
  /** Whether it lies among the progress of the person who is asked, and may be theirs or of a guest. */
  readonly isAmongOwn?: boolean;
  /** What a phrase means, by its id, to name the first ones of `found.phrases`. */
  readonly meaningOf?: ((id: string) => string | undefined) | undefined;
  /** Whether it was opened from Settings. Everywhere else it says that Settings has it too. */
  readonly isInSettings?: boolean;
  /** Whether a yes could not be carried out. */
  readonly hasFailed?: boolean;
  readonly isAdding?: boolean;
  readonly onAnswer: (isTheirs: boolean) => void;
  /** Closed without an answer: nothing is added. */
  readonly onLater: () => void;
}

/**
 * "Are these phrases yours?". Only a yes adds something to the account: a wrong one would mix two people for good. About
 * their own progress somebody must answer before they go on, because nothing is sent before that. In Settings they can
 * close it.
 */
export function ClaimSheet({
  open,
  found,
  isAmongOwn = false,
  meaningOf,
  isInSettings = false,
  hasFailed = false,
  isAdding = false,
  onAnswer,
  onLater,
  finalFocus,
}: ClaimSheetProps) {
  const isDesktop = useIsDesktop();
  const device = isDesktop ? "device" : "phone";
  const words = isAmongOwn ? wordsAmongOwn(found, device, meaningOf) : wordsFor(found, device);
  return (
    <QuestionSheet
      open={open}
      onClose={isAmongOwn && !isInSettings ? undefined : onLater}
      title={words.title}
      text={isInSettings || isAmongOwn ? words.text : `${words.text} ${canWait}`}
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

type DeviceWord = "phone" | "device";

/** It speaks of the phrases, not of a somebody, who would sound like a stranger on the phone. */
function wordsFor({ opened, saved }: UnclaimedProgress, device: DeviceWord) {
  const [ask, these, they, stay] = asksOf(Math.max(opened, saved));
  return {
    title: ask,
    text: `${whatWasDone(opened, saved)} on this ${device} without an account. Only a yes adds ${they} to yours. If ${these} not yours, ${stay} on this ${device}, unseen.`,
    yes: `Yes, add ${they} to my account`,
    no: `No, ${these} not mine`,
  };
}

function wordsAmongOwn(
  { opened, saved, phrases: ids = [] }: UnclaimedProgress,
  device: DeviceWord,
  meaningOf: ClaimSheetProps["meaningOf"],
) {
  const [ask, these, they, stay, was] = asksOf(ids.length || Math.max(opened, saved));
  const names = namesOf(
    ids.flatMap((id) => meaningOf?.(id) ?? []),
    ids.length,
  );
  return {
    title: ask,
    text: `${was} on this ${device}, and the app does not know by whom${names}. If ${these} not yours, ${stay} on this ${device}, unseen. You can still add ${they} later in Settings.`,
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
  if (count === 0)
    return ["Is this progress yours?", "it is", "it", "it stays", "Something was learned"] as const;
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

function whatWasDone(opened: number, saved: number): string {
  if (opened === 1 && saved === 1) return "1 phrase was opened and saved";
  if (opened === 0) return `${phrases(saved)} saved`;
  if (saved === 0) return `${phrases(opened)} opened`;
  return `${phrases(opened)} opened and ${saved} ${saved === 1 ? "was" : "were"} saved`;
}

function phrases(count: number): string {
  return count === 1 ? "1 phrase was" : `${count} phrases were`;
}
