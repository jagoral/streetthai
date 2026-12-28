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
  device,
  onSignIn,
  className,
}: AlsoHereProps) {
  const questions = useUnclaimed(isSignedIn ? unclaimed : undefined);
  const removable = left?.toRemove() ?? [];
  if (questions.length + removable.length + others.length === 0) return null;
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
      {others.map(({ id, hint }) => (
        <p
          key={id}
          className={cn(settingsRowClassName, "flex-col items-start gap-0.5 active:bg-transparent")}
        >
          <span className="text-ui-lead">{progressOf(hint)}</span>
          <span className="text-ui-sm text-muted-foreground">{hiddenDetail}</span>
        </p>
      ))}
    </section>
  );
}

const hiddenDetail = "Hidden. It comes back when its owner signs in.";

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
