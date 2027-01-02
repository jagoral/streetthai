import { cn } from "../../lib/utils.ts";
import { answerEdge, softLift } from "./talk-classes.ts";

export interface QuietButtonProps {
  onPress: () => void;
  /** An edge says that it is an answer, such as "Just nod". Without it, it is a small way beside the main one. */
  isAnswer?: boolean;
  className?: string;
  children: string;
}

/** A small white button of a talk, on the ground or under the wide one. */
export function QuietButton({ onPress, isAnswer = false, className, children }: QuietButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "flex min-h-11 items-center justify-center rounded-3xl bg-card px-4.5 py-1.5 text-center text-ui-lead text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
        isAnswer ? answerEdge : softLift,
        className,
      )}
    >
      {children}
    </button>
  );
}
