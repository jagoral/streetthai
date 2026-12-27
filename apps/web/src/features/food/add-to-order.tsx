import type { OrderChange } from "@streetthai/content";
import { Fragment } from "react";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";

export interface AddToOrderProps {
  readonly changes: readonly OrderChange[];
  readonly chosen: readonly OrderChange[];
  readonly onToggle: (change: OrderChange) => void;
}

/** What somebody can ask for. A press adds it to the plate, and a second press takes the same thing back. */
export function AddToOrder({ changes, chosen, onToggle }: AddToOrderProps) {
  if (changes.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Change your order"
      className="flex w-full flex-wrap justify-center gap-x-1.5 gap-y-2 px-2 pt-3 compact:pt-2 short:pt-1.5"
    >
      {changes.map((change, index) => {
        const isSmall = index >= largest;
        const isOn = chosen.includes(change);
        const button = (
          <button
            key={change.id}
            type="button"
            aria-pressed={isOn}
            data-practice=""
            onMouseDown={keepFocus}
            onClick={() => onToggle(change)}
            className={cn(
              "flex items-center rounded-full font-medium text-[#112d4e] outline-[#112d4e] transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 aria-pressed:bg-[#112d4e] aria-pressed:text-[#fff] motion-reduce:active:scale-100 forced-colors:border forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]",
              isSmall
                ? "relative min-h-9 gap-1 bg-[#ffffffd9] pr-3 pl-2 text-ui-md max-[374px]:pr-2.5 max-[374px]:pl-1.5 before:absolute before:-inset-1"
                : "min-h-12 gap-2 bg-[#fff] px-4.5 text-ui-lead shadow-[0_2px_6px_rgb(20_30_50/0.18)] compact:gap-1.5 compact:px-3.5 compact:text-ui-md",
            )}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className={isSmall ? "size-4 shrink-0" : "size-5 shrink-0"}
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
        return index === largest ? (
          <Fragment key={change.id}>
            <span aria-hidden="true" className="h-0 basis-full" />
            {button}
          </Fragment>
        ) : (
          button
        );
      })}
    </div>
  );
}

/** How many wishes have a large button. The others are for a lighter meal. */
const largest = 2;

export interface AddedProps {
  /** The meat that was chosen in place of the usual one. */
  readonly meat: string | undefined;
  readonly chosen?: readonly OrderChange[];
  readonly className: string;
}

/** What is not as usual in the order, in a few words that go on after the name of the dish. The meat stands first, so that nobody orders pork without noticing. */
export function Added({ meat, chosen = [], className }: AddedProps) {
  const names = [...(meat === undefined ? [] : [meat]), ...chosen.map(({ name }) => name)];
  return (
    <p data-slot="added" className={className}>
      {names.map((name, index) => (
        <Fragment key={name}>
          <span className="added-word inline-block">
            {name.charAt(0).toLowerCase() + name.slice(1)}
            {index < names.length - 1 && ","}
          </span>{" "}
        </Fragment>
      ))}
    </p>
  );
}
