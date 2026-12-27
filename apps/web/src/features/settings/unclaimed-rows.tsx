import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { ClaimDialog } from "../account/claim-dialog.tsx";
import { SettingsRowContent, settingsRowClassName } from "./settings-row.tsx";

/** The way back after a no, or after the question was closed. */
export interface UnclaimedOffer {
  readonly look: () => Promise<readonly UnclaimedQuestion[]>;
  readonly loadAnew: () => void;
}

export interface UnclaimedRowsProps {
  readonly offer: UnclaimedOffer;
  readonly device: "phone" | "device";
  readonly className?: string;
}

/** A row for each progress that was made here without an account. Without any, or when this device cannot look, none. */
export function UnclaimedRows({ offer, device, className }: UnclaimedRowsProps) {
  const [questions, setQuestions] = useState<readonly UnclaimedQuestion[]>([]);
  const hasLooked = useRef(false);

  useEffect(() => {
    if (hasLooked.current) return;
    hasLooked.current = true;
    offer.look().then(setQuestions, () => {});
  }, [offer]);

  return questions.map((question, index) => (
    <UnclaimedRow
      key={index}
      question={question}
      loadAnew={offer.loadAnew}
      device={device}
      className={className}
    />
  ));
}

interface UnclaimedRowProps {
  readonly question: UnclaimedQuestion;
  readonly loadAnew: () => void;
  readonly device: "phone" | "device";
  readonly className: string | undefined;
}

function UnclaimedRow({ question, loadAnew, device, className }: UnclaimedRowProps) {
  const row = useRef<HTMLButtonElement>(null);
  const [isOpen, setOpen] = useState(false);
  const { opened, saved } = question.found;
  const isAmongOwn = question.isAmongOwn === true;
  const counts = [
    ...(opened > 0 ? [`${opened} opened`] : []),
    ...(saved > 0 ? [`${saved} saved`] : []),
  ].join(" and ");
  return (
    <>
      <button
        ref={row}
        type="button"
        onClick={() => setOpen(true)}
        className={cn(settingsRowClassName, className)}
      >
        <SettingsRowContent
          title={isAmongOwn ? "Phrases that wait for your answer" : "Phrases without an account"}
          detail={
            isAmongOwn
              ? `Until you answer, nothing from this ${device} is added to your account`
              : `${counts} on this ${device}`
          }
        />
      </button>
      <ClaimDialog
        question={question}
        open={isOpen}
        onClose={() => setOpen(false)}
        loadAnew={loadAnew}
        isInSettings
        finalFocus={row}
      />
    </>
  );
}
