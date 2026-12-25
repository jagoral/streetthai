import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cn } from "../../lib/utils.ts";

export type ToggleProps = TogglePrimitive.Props;

/** The look of every toggle. A page repeats it for each of its toggles, so keep it short. */
export const toggleLook =
  "inline-flex items-center justify-center gap-1 rounded-lg text-ui-sm font-medium whitespace-nowrap transition-all outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-pressed:bg-muted [&_svg]:pointer-events-none [&_svg]:shrink-0 bg-transparent h-8 min-w-8 px-2.5";

export function Toggle({ className, ...props }: ToggleProps) {
  return <TogglePrimitive data-slot="toggle" className={cn(toggleLook, className)} {...props} />;
}
