import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cn } from "../../lib/utils.ts";

export type ToggleProps = TogglePrimitive.Props;

/** The look of every toggle. A page repeats it for each of them, so what no toggle changes is in `toggle-base`. */
export const toggleLook =
  "toggle-base gap-1 rounded-lg text-ui-sm font-medium transition-all hover:bg-muted hover:text-foreground aria-pressed:bg-muted bg-transparent h-8 min-w-8 px-2.5";

export function Toggle({ className, ...props }: ToggleProps) {
  return <TogglePrimitive data-slot="toggle" className={cn(toggleLook, className)} {...props} />;
}
