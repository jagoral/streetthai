import { useRef, useState } from "react";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { ClaimDialog, type ClaimDialogProps } from "../account/claim-dialog.tsx";
import { SettingsRowContent, settingsRowClassName } from "./settings-row.tsx";

/** The way back after a no. */
export interface UnclaimedOffer {
  readonly look: () => Promise<readonly UnclaimedQuestion[]>;
  readonly loadAnew: () => void;
  readonly meaningOf: ClaimDialogProps["meaningOf"];
}

export interface UnclaimedRowProps {
  readonly question: UnclaimedQuestion;
  readonly offer: UnclaimedOffer;
}

/** Progress that was made here without an account. It opens the question whose it is. */
export function UnclaimedRow({ question, offer }: UnclaimedRowProps) {
  const row = useRef<HTMLButtonElement>(null);
  const [isOpen, setOpen] = useState(false);
  const count = question.found.phrases.length;
  const what = count === 0 ? "Progress" : count === 1 ? "1 phrase" : `${count} phrases`;
  return (
    <>
      <button
        ref={row}
        type="button"
        onClick={() => setOpen(true)}
        className={settingsRowClassName}
      >
        <SettingsRowContent
          title={`${what} without an account`}
          detail={
            count > 1
              ? "If they are yours, add them to your account."
              : "If it is yours, add it to your account."
          }
        />
      </button>
      <ClaimDialog
        question={question}
        open={isOpen}
        onClose={() => setOpen(false)}
        loadAnew={offer.loadAnew}
        meaningOf={offer.meaningOf}
        finalFocus={row}
      />
    </>
  );
}
