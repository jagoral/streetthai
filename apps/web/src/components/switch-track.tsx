import { cn } from "../lib/utils.ts";

export interface SwitchTrackProps {
  isOn: boolean;
}

/** The picture of a switch, inside a button that has the role and the name. */
export function SwitchTrack({ isOn }: SwitchTrackProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-6 w-10 shrink-0 rounded-full p-0.75 transition-colors duration-120 ease-settle forced-colors:outline-1",
        isOn ? "bg-primary" : "bg-secondary",
      )}
    >
      <span
        className={cn(
          "size-4.5 rounded-full transition-[translate,background-color] duration-120 ease-settle forced-colors:bg-[ButtonText]",
          isOn ? "translate-x-4 bg-primary-foreground" : "bg-muted-foreground",
        )}
      />
    </span>
  );
}
