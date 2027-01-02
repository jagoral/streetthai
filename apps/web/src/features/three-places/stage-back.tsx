import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { useWayBack, type WayBack } from "../../lib/came-from.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";

export interface StageBackProps {
  /** Where it leads when no page of the three places led here. */
  to: WayBack;
  className?: string;
}

/**
 * The way back on a laptop, with the key that takes it too, unless somebody types. The page gives the key to
 * `useStageKeys`.
 */
export function StageBack({ to, className }: StageBackProps) {
  const { name, link } = useWayBack(to);
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Link
        {...link}
        aria-label={`Back to ${name}`}
        aria-keyshortcuts="Escape"
        className="-ml-3 flex min-h-11 items-center gap-1 rounded-full pr-4 pl-2.75 text-ui-lead font-medium transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill"
      >
        <Chevron direction="back" className="size-5.5 shrink-0" />
        {name}
      </Link>
      <span className="group-has-[input:focus]/list-stage:hidden">
        <KeyHint>Esc</KeyHint>
      </span>
    </div>
  );
}
