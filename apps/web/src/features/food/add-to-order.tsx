import type { OrderChange } from "@streetthai/content";
import { Fragment } from "react";
import { keepFocus } from "../../stage/stage-keys.ts";
import { moveWithArrows } from "./arrow-focus.ts";
import { useNamesInOneRow } from "./use-names-in-one-row.ts";

export interface AddToOrderProps {
  readonly changes: readonly OrderChange[];
  readonly chosen: readonly OrderChange[];
  readonly onToggle: (change: OrderChange) => void;
}

/** What somebody can ask for. A press adds it to the plate, and a second press takes the same thing back. The arrow keys move through the wishes. */
export function AddToOrder({ changes, chosen, onToggle }: AddToOrderProps) {
  if (changes.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Change your order"
      onKeyDown={moveWithArrows}
      className="flex w-full flex-wrap justify-center gap-x-1.5 gap-y-1.5 px-2 pt-2.5 max-[374px]:px-1 compact:pt-2 short:pt-1.5"
    >
      {changes.map((change) => {
        const isOn = chosen.includes(change);
        return (
          <button
            key={change.id}
            type="button"
            aria-pressed={isOn}
            data-practice=""
            onMouseDown={keepFocus}
            onClick={() => onToggle(change)}
            className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#fff] pr-4 pl-3 text-ui-md shadow-[0_2px_6px_rgb(20_30_50/0.18)] max-[429px]:gap-1 max-[429px]:pr-3 max-[429px]:pl-2.5 font-medium text-[#112d4e] outline-[#112d4e] transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 aria-pressed:bg-[#112d4e] aria-pressed:text-[#fff] motion-reduce:active:scale-100 forced-colors:border forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4.5 shrink-0"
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
  /** The meat that was chosen in place of the usual one. */
  readonly meat: string | undefined;
  /** What the Learner asks for, on a phone. The line then begins with "You ask for", so that "no chili" is a request and never a fact about the dish. */
  readonly chosen?: readonly OrderChange[];
  readonly className: string;
}

/**
 * What is not as usual in the order, in a few words that go on after the name of the dish. The meat stands first, so that
 * nobody orders pork without noticing. It is one row that counts the names that do not fit, because a second row would push
 * the buttons away from under the finger.
 */
export function Added({ meat, chosen, className }: AddedProps) {
  const names = [...(meat === undefined ? [] : [meat]), ...(chosen ?? []).map(({ name }) => name)];
  const { row, shown } = useNamesInOneRow(names);
  const others = names.length - shown;
  return (
    <p ref={row} data-slot="added" className={className}>
      {chosen !== undefined && names.length > 0 && "You ask for: "}
      {names.slice(0, shown).map((name, index) => (
        <Fragment key={name}>
          <span className="added-word inline-block">
            {name.charAt(0).toLowerCase() + name.slice(1)}
            {index < shown - 1 && ","}
          </span>{" "}
        </Fragment>
      ))}
      {others > 0 && (
        <span className="inline-block">
          <span aria-hidden="true">+{others}</span>
          <span className="sr-only">and {others} more</span>
        </span>
      )}
    </p>
  );
}
