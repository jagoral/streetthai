import { cn } from "../../lib/utils.ts";
import { softLift } from "./talk-classes.ts";
import { TalkIcon, type TalkIconName } from "./talk-icon.tsx";

export interface SideButtonProps {
  icon: TalkIconName;
  onPress: () => void;
  children: string;
}

/** A small round button beside the large one, with its word under it. */
export function SideButton({ icon, onPress, children }: SideButtonProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="group mx-auto flex min-w-14 touch-control flex-col items-center gap-1.5 pt-5 text-center text-[min(0.9375rem,24px)]/[1.27]"
    >
      <span
        className={cn(
          softLift,
          "flex size-14 items-center justify-center rounded-full bg-card transition-[scale] duration-120 ease-settle group-active:scale-96 motion-reduce:group-active:scale-100 forced-colors:border",
        )}
      >
        <TalkIcon name={icon} className={icon === "help" ? "size-7.5" : "size-6.5"} />
      </span>
      {children}
    </button>
  );
}
