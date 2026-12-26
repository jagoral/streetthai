import type { BuildUpSummary, PhraseGate } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { buildUpLink, buildUpName } from "../topics/topic-words.ts";

export interface BuildUpRowProps {
  buildUp: BuildUpSummary;
  gate: PhraseGate;
  /** Its name for the way back. */
  opener: string;
  focusReturn: FocusReturn;
}

/**
 * The way into a Build-up, above the Scene that it ends in, and on a desktop under the title of that Scene.
 * In a locked Topic it has a lock, as a locked Word Set has, and leads to the Thailand Pass.
 * While the access is not known it is text.
 */
export function BuildUpRow({ buildUp, gate, opener: name, focusReturn }: BuildUpRowProps) {
  const opener = useOpener(focusReturn, name);
  const words = <RowWords buildUp={buildUp} />;
  if (gate === "unknown") {
    return <li className={cn(rowClassName, "text-muted-foreground")}>{words}</li>;
  }
  const isLocked = gate === "locked";
  return (
    <li data-slot="build-up-row">
      <Link
        {...buildUpLink(buildUp, isLocked)}
        {...opener}
        aria-label={isLocked ? `${buildUpName(buildUp)}, with the Thailand Pass` : undefined}
        className={cn(
          rowClassName,
          "transition-colors duration-120 ease-settle touch-control active:bg-tab-pill lg:select-none lg:hover:bg-muted lg:active:bg-tab-pill",
          isLocked && "text-muted-foreground",
        )}
      >
        {words}
        {isLocked ? (
          <LockIcon className="size-4.5 shrink-0 text-muted-foreground" />
        ) : (
          <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
        )}
      </Link>
    </li>
  );
}

const rowClassName =
  "flex min-h-19 lg:min-h-18 items-center gap-3 rounded-[1.25rem] bg-card px-4 py-3 text-card-foreground wrap-anywhere";

interface RowWordsProps {
  buildUp: BuildUpSummary;
}

function RowWords({ buildUp }: RowWordsProps) {
  const { phrase, tones } = buildUp;
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-ui-lead font-medium lg:text-ui-note lg:text-balance">
        {buildUpName(buildUp)}
      </span>{" "}
      <span className="text-ui-sm text-balance text-muted-foreground">
        In {tones.male.length} steps: “{asTitle(phrase.meaning)}”
      </span>
    </span>
  );
}
