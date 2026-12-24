import { cn } from "../../lib/utils.ts";

export interface RunRowsProps {
  total: number;
  missed: ReadonlySet<number>;
  /** Fewer and thicker dashes, for a run with nothing missed. */
  isLarge?: boolean;
}

/**
 * One finished run on a phone as rows of short straight dashes, one for each price, with the ball at
 * rest on the last. It is never a tone.
 */
export function RunRows({ total, missed, isLarge = false }: RunRowsProps) {
  const columns = isLarge ? 5 : 8;
  const last = total - 1;
  const lastCell = {
    gridColumnStart: (last % columns) + 1,
    gridRowStart: Math.floor(last / columns) + 1,
  };
  const colorOf = (index: number) => (missed.has(index) ? "bg-stroke-locked" : "bg-foreground");
  return (
    <div
      aria-hidden="true"
      data-slot="run-rows"
      className={cn(
        "grid shrink-0",
        isLarge ? "grid-cols-5 gap-x-3 gap-y-15 py-7.5" : "grid-cols-8 gap-x-2.5 gap-y-7.5 py-3.75",
      )}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          data-heard={!missed.has(index)}
          className={cn("rounded-full", isLarge ? "h-5" : "h-3", colorOf(index))}
          style={index === last ? lastCell : undefined}
        />
      ))}
      <span
        className={cn(
          "justify-self-end rounded-full ring-4 ring-background",
          isLarge ? "-my-2.5 mr-0.5 size-10" : "-my-2.25 -mr-2.25 size-7.5",
          colorOf(last),
        )}
        style={lastCell}
      />
    </div>
  );
}
