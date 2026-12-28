import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import type { HiddenProgress, LeftProgress } from "./left-progress.ts";
import { LeftProgressRow, progressOf, type LeftProgressRowProps } from "./left-progress-row.tsx";
import { settingsRowClassName } from "./settings-row.tsx";
import { UnclaimedRow, type UnclaimedOffer } from "./unclaimed-row.tsx";

export interface AlsoHereProps extends Pick<LeftProgressRowProps, "device" | "onSignIn"> {
  readonly isSignedIn: boolean;
  readonly left: Pick<LeftProgress, "toRemove"> | undefined;
  readonly unclaimed: UnclaimedOffer | undefined;
  /** Progress of others that only they can bring back. */
  readonly others: readonly HiddenProgress[];
  /** How many phrases of nobody wait for a sign-in. */
  readonly ofNobody: number;
  readonly className?: string;
}

/**
 * The one place that says what else is on this device: whose it is, whether it is hidden, and what can be done with it. It
 * is not there when nothing is.
 */
export function AlsoHere({
  isSignedIn,
  left,
  unclaimed,
  others,
  ofNobody,
  device,
  onSignIn,
  className,
}: AlsoHereProps) {
  const questions = useUnclaimed(isSignedIn ? unclaimed : undefined);
  const removable = left?.toRemove() ?? [];
  if (questions.length + removable.length + others.length + ofNobody === 0) return null;
  return (
    <section aria-label={`Also on this ${device}`} className={cn("flex flex-col", className)}>
      <h2 className="px-3 pb-1 text-ui-sm text-muted-foreground">{`Also on this ${device}`}</h2>
      {unclaimed !== undefined &&
        questions.map((question, index) => (
          <UnclaimedRow key={index} question={question} offer={unclaimed} />
        ))}
      {removable.map((one) => (
        <LeftProgressRow key={one.id} leftProgress={one} device={device} onSignIn={onSignIn} />
      ))}
      {ofNobody > 0 && (
        <PlainRow
          title={`${ofNobody === 1 ? "1 phrase" : `${ofNobody} phrases`} without an account`}
          detail="Hidden. Sign in, and the app asks if they are yours."
        />
      )}
      {others.map(({ id, hint }) => (
        <PlainRow key={id} title={progressOf(hint)} detail="Hidden until its owner signs in." />
      ))}
    </section>
  );
}

interface PlainRowProps {
  readonly title: string;
  readonly detail: string;
}

/** Says something and leads nowhere. */
function PlainRow({ title, detail }: PlainRowProps) {
  return (
    <p className={cn(settingsRowClassName, "flex-col items-start gap-0.5 active:bg-transparent")}>
      <span className="text-ui-lead">{title}</span>
      <span className="text-ui-sm text-muted-foreground">{detail}</span>
    </p>
  );
}

/** Without any, or when this device cannot look, none. A name alone has no row, because it is never added. */
function useUnclaimed(offer: UnclaimedOffer | undefined): readonly UnclaimedQuestion[] {
  const [questions, setQuestions] = useState<readonly UnclaimedQuestion[]>([]);
  const hasLooked = useRef(false);

  useEffect(() => {
    if (hasLooked.current || offer === undefined) return;
    hasLooked.current = true;
    offer.look().then(
      (all) => setQuestions(all.filter(({ found }) => found.isOnlyAboutThem !== true)),
      () => {},
    );
  }, [offer]);

  return questions;
}
