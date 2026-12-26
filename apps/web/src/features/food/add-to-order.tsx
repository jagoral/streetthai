import type { OrderChange, OrderChangeId } from "@streetthai/content";
import { Fragment } from "react";
import { keepFocus } from "../../stage/stage-keys.ts";

export interface AddToOrderProps {
  readonly changes: readonly OrderChange[];
  readonly chosen: readonly OrderChange[];
  readonly onToggle: (id: OrderChangeId) => void;
}

/** What somebody can ask for. A press adds it to the plate, and a second press takes the same thing back. */
export function AddToOrder({ changes, chosen, onToggle }: AddToOrderProps) {
  if (changes.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Change your order"
      className="flex w-full flex-wrap justify-center gap-2 px-3 pt-3 compact:pt-2 short:pt-1.5"
    >
      {changes.map((change) => {
        const isOn = chosen.includes(change);
        return (
          <button
            key={change.id}
            type="button"
            aria-pressed={isOn}
            onMouseDown={keepFocus}
            onClick={() => onToggle(change.id)}
            className="flex min-h-12 items-center gap-2 rounded-full bg-[#fff] px-4.5 text-ui-lead font-medium text-[#112d4e] shadow-[0_2px_6px_rgb(20_30_50/0.18)] outline-[#112d4e] transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 aria-pressed:bg-[#112d4e] aria-pressed:text-[#fff] compact:gap-1.5 compact:px-3.5 compact:text-ui-md motion-reduce:active:scale-100 forced-colors:border forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={isOn ? "M5 12.5l4.5 4.5L19 7.5" : "M12 5v14M5 12h14"} />
            </svg>
            {change.name}
          </button>
        );
      })}
    </div>
  );
}

export interface AddedProps {
  readonly chosen: readonly OrderChange[];
  readonly className: string;
}

/** What was added to the order, in a few words that go on after the name of the dish. */
export function Added({ chosen, className }: AddedProps) {
  return (
    <p aria-live="polite" data-slot="added" className={className}>
      {chosen.map(({ id, name }, index) => (
        <Fragment key={id}>
          <span className="added-word inline-block">
            {name.charAt(0).toLowerCase() + name.slice(1)}
            {index < chosen.length - 1 && ","}
          </span>{" "}
        </Fragment>
      ))}
    </p>
  );
}
