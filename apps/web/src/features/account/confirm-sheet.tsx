import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { namesOf, type ClaimSheetProps, type UnclaimedProgress } from "./claim-sheet.tsx";
import {
  answerClassName,
  hintClassName,
  mainAnswerClassName,
  QuestionSheet,
} from "./question-sheet.tsx";

export interface ConfirmSheetProps extends Pick<
  ClaimSheetProps,
  "found" | "meaningOf" | "problem" | "finalFocus"
> {
  /** The email address of the account that gets it. */
  readonly account: string;
  readonly isAdding: boolean;
  readonly onConfirm: () => void;
  /** Back to the question, which is still open. */
  readonly onBack: () => void;
}

/**
 * The way back stands first, where the yes was, so a quick second tap adds nothing. After a yes it shows what goes into which account. Nothing is written before the tap here, so a wrong yes costs nothing,
 * and after a stop the question comes again.
 */
export function ConfirmSheet({
  found,
  account,
  meaningOf,
  problem,
  isAdding,
  onConfirm,
  onBack,
  finalFocus,
}: ConfirmSheetProps) {
  const device = useIsDesktop() ? "device" : "phone";
  const count = found.phrases.length;
  const them = count > 1 ? "them" : "it";
  return (
    <QuestionSheet
      open
      title={`Add ${whatOf(count)} to your account?`}
      text={
        <>
          {`${namesOf(found.phrases, meaningOf) || `What was learned or changed on this ${device}`} ${count > 1 ? "go" : "goes"} into the account `}
          <strong className={cn(hintClassName, "font-medium text-foreground")}>{account}.</strong>
          {comesAlong(found, device)}
          <span className="mt-3 block">
            {`Then ${count > 1 ? "they are" : "it is"} mixed with everything else in this account. This cannot be undone.`}
          </span>
        </>
      }
      finalFocus={finalFocus}
    >
      {problem !== undefined && (
        <p role="alert" className="pb-1 text-ui-md">
          {problem}
        </p>
      )}
      <button type="button" onClick={onBack} className={answerClassName}>
        Go back to the question
      </button>
      <button
        type="button"
        onClick={onConfirm}
        aria-busy={isAdding}
        className={mainAnswerClassName}
      >
        {`Put ${them} into my account`}
      </button>
    </QuestionSheet>
  );
}

function whatOf(count: number): string {
  if (count === 0) return "this progress";
  return count === 1 ? "this phrase" : `${count} phrases`;
}

function comesAlong(
  { isAnythingRemoved, hasNameToo }: UnclaimedProgress,
  device: "phone" | "device",
): string {
  return [
    isAnythingRemoved ? " What was removed here is removed from your account too." : "",
    hasNameToo
      ? ` The app then also uses what else was left on this ${device}: the name, the country, the work, the days that somebody told about, or the last talk.`
      : "",
  ].join("");
}
