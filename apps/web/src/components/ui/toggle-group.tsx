import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { cn } from "../../lib/utils.ts";
import { toggleLook } from "./toggle.tsx";

export type ToggleGroupProps = ToggleGroupPrimitive.Props;

export type ToggleGroupItemProps = TogglePrimitive.Props;

export function ToggleGroup({ className, ...props }: ToggleGroupProps) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      className={cn("flex w-fit flex-row items-center rounded-lg gap-2", className)}
      {...props}
    />
  );
}

export function ToggleGroupItem({ className, ...props }: ToggleGroupItemProps) {
  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      className={cn("shrink-0 focus:z-10 focus-visible:z-10", toggleLook, className)}
      {...props}
    />
  );
}
