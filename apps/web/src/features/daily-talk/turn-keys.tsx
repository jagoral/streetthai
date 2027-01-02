import type { ReactNode } from "react";
import { cn } from "../../lib/utils.ts";
import { softLift } from "./talk-classes.ts";
import { TalkIcon, type TalkIconName } from "./talk-icon.tsx";

export interface TurnKeysProps {
  /** The wide button, such as "I said it aloud". */
  children: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
}

/** One wide button, and under it at most two small ways beside it. Each keeps its place while another one is away. */
export function TurnKeys({ children, left, right }: TurnKeysProps) {
  return (
    <div className="grid w-full gap-3">
      {children}
      <div className="grid min-h-11 grid-cols-[2fr_3fr] gap-2.5">
        <div>{left}</div>
        <div>{right}</div>
      </div>
    </div>
  );
}

export interface SmallKeyProps {
  icon: TalkIconName;
  onPress: () => void;
  children: string;
}

/** A small light button with its sign and its word, as "Slower" and "I can't talk here". */
export function SmallKey({ icon, onPress, children }: SmallKeyProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        softLift,
        "flex min-h-11 w-full touch-control items-center justify-center gap-2 rounded-3xl bg-card px-3 py-1.5 text-center text-ui-note text-card-foreground transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
      )}
    >
      <TalkIcon name={icon} className="size-5" />
      {children}
    </button>
  );
}
