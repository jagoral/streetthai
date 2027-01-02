import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { answerClassName, mainAnswerClassName, QuestionSheet } from "../account/question-sheet.tsx";
import type { DiaryCopy } from "../days/make-copy.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { copyOfDays } from "./copy-of-days.ts";
import { keepCopyName } from "./days-words.ts";
import { useDaysPhone, useMyDays } from "./my-days.ts";
import { OpenCopyButton } from "./open-copy-button.tsx";

export interface KeepCopySheetProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Makes the one file of the diary and hands it over with the next tap, because a browser opens its share sheet only
 * right after one. An older copy opens here too.
 */
export function KeepCopySheet({ isOpen, onClose }: KeepCopySheetProps) {
  const { billingApi } = useRouteContext({ from: "__root__" });
  const isSignedIn = useLearnerSession(billingApi.session) !== null;
  return (
    <QuestionSheet
      open={isOpen}
      onClose={onClose}
      title={keepCopyName}
      text={
        <>
          One page that you can read anywhere, and that this app can open again on a new phone.
          {isSignedIn && " Your account knows only which lines you practised, and when."}
        </>
      }
    >
      {isOpen && <Answers onClose={onClose} />}
    </QuestionSheet>
  );
}

type Answering = Pick<KeepCopySheetProps, "onClose">;

function Answers({ onClose }: Answering) {
  const { diary } = useMyDays();
  const phone = useDaysPhone();
  const isDesktop = useIsDesktop();
  const { copying, tryAgain } = useCopy();
  const hand = isDesktop ? "Save it" : "Save or send it";

  async function keep({ html, name, day, at }: DiaryCopy) {
    if (!(await phone.keep(new File([html], name, { type: "text/html" })))) return;
    diary.keptCopy({ day, at });
    onClose();
  }

  return (
    <>
      {copying.state === "failed" ? (
        <>
          <p role="status" className="text-ui-md">
            The copy could not be made. Nothing is lost.
          </p>
          <button type="button" onClick={tryAgain} className={mainAnswerClassName}>
            Try again
          </button>
        </>
      ) : (
        <button
          type="button"
          aria-disabled={copying.state === "making"}
          onClick={() => copying.state === "ready" && void keep(copying.copy)}
          className={cn(mainAnswerClassName, "aria-disabled:opacity-60")}
        >
          {copying.state === "making" ? "Making your copy…" : hand}
        </button>
      )}
      <OpenCopyButton className={answerClassName} onRead={({ isOpen }) => isOpen && onClose()} />
    </>
  );
}

type Copying =
  | { readonly state: "making" | "failed" }
  | { readonly state: "ready"; readonly copy: DiaryCopy };

interface MakingCopy {
  readonly copying: Copying;
  readonly tryAgain: () => void;
}

function useCopy(): MakingCopy {
  const { clock, content, db } = useRouteContext({ from: "__root__" });
  const { diary } = useMyDays();
  const phone = useDaysPhone();
  const voice = useLearnerVoice(db);
  const [tries, setTries] = useState(0);
  const [made, setMade] = useState<Made>();
  useEffect(() => {
    let isWanted = true;
    const settle = (copying: Copying) => {
      if (isWanted) setMade({ of: tries, copying });
    };
    const { entries } = diary.read();
    copyOfDays({ entries, today: diary.today(), now: clock.now(), voice, content, phone }).then(
      (copy) => settle({ state: "ready", copy }),
      () => settle({ state: "failed" }),
    );
    return () => {
      isWanted = false;
    };
  }, [clock, content, diary, phone, tries, voice]);
  return {
    copying: made?.of === tries ? made.copying : { state: "making" },
    tryAgain: () => setTries((count) => count + 1),
  };
}

interface Made {
  readonly of: number;
  readonly copying: Copying;
}
