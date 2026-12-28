import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { ClaimDialog, type ClaimDialogProps } from "../account/claim-dialog.tsx";
import { SettingsRowContent, settingsRowClassName } from "./settings-row.tsx";

/** The way back after a no. */
export interface UnclaimedOffer {
  readonly look: () => Promise<readonly UnclaimedQuestion[]>;
  readonly loadAnew: () => void;
  readonly meaningOf: ClaimDialogProps["meaningOf"];
}

export interface UnclaimedRowsProps {
  readonly offer: UnclaimedOffer;
  readonly device: "phone" | "device";
  readonly className?: string;
}

/** A row for each progress that was made here without an account. Without any, or when this device cannot look, none. A name alone has none, because it is never added. */
export function UnclaimedRows({ offer, device, className }: UnclaimedRowsProps) {
  const [questions, setQuestions] = useState<readonly UnclaimedQuestion[]>([]);
  const hasLooked = useRef(false);

  useEffect(() => {
    if (hasLooked.current) return;
    hasLooked.current = true;
    offer.look().then(
      (all) => setQuestions(all.filter(({ found }) => found.isOnlyAboutThem !== true)),
      () => {},
    );
  }, [offer]);

  return questions.map((question, index) => (
    <UnclaimedRow
      key={index}
      question={question}
      loadAnew={offer.loadAnew}
      meaningOf={offer.meaningOf}
      device={device}
      className={className}
    />
  ));
}

interface UnclaimedRowProps {
  readonly question: UnclaimedQuestion;
  readonly loadAnew: () => void;
  readonly meaningOf: ClaimDialogProps["meaningOf"];
  readonly device: "phone" | "device";
  readonly className: string | undefined;
}

function UnclaimedRow({ question, loadAnew, meaningOf, device, className }: UnclaimedRowProps) {
  const row = useRef<HTMLButtonElement>(null);
  const [isOpen, setOpen] = useState(false);
  const count = question.found.phrases.length;
  const [what, detail] =
    count === 0
      ? ["progress", "Not in an account yet"]
      : ["phrases", `${count} ${count === 1 ? "phrase is" : "phrases are"} not in an account yet`];
  return (
    <>
      <button
        ref={row}
        type="button"
        onClick={() => setOpen(true)}
        className={cn(settingsRowClassName, className)}
      >
        <SettingsRowContent title={`Add ${what} from this ${device}`} detail={detail} />
      </button>
      <ClaimDialog
        question={question}
        open={isOpen}
        onClose={() => setOpen(false)}
        loadAnew={loadAnew}
        meaningOf={meaningOf}
        finalFocus={row}
      />
    </>
  );
}
