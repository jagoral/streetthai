import type { ShortOrder, Voice } from "@streetthai/content";
import { spokenWords } from "@streetthai/ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import type { WordsBox } from "../../stage/stage-words.tsx";

export interface MeatChoiceProps {
  /** The word that it stands round, over its meaning. Without it the button stands under the line, with its name. */
  readonly box: WordsBox | undefined;
  readonly choices: readonly ShortOrder[];
  readonly choice: ShortOrder;
  readonly voice: Voice;
  readonly onChoose: (order: ShortOrder) => void;
  /** Hears that the list opens or closes, so that nothing else stands open over it. */
  readonly onToggle: () => void;
  /** Whether the choices stand side by side over the width of the line, as on a phone, where the page moves up when the
   * button at its foot would cover them. */
  readonly isFlat: boolean;
}

/**
 * The word of an order that somebody can change, and what it can be. The list closes with a choice, so that
 * the whole order is in sight while it sounds, and with a press beside it, with Escape, or with a second press on the
 * word.
 */
export function MeatChoice({
  box,
  choices,
  choice,
  voice,
  onChoose,
  onToggle,
  isFlat,
}: MeatChoiceProps) {
  const place = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { name } = choice.choice ?? { name: "" };
  const beside = isFlat ? 5 : 8;

  useLayoutEffect(() => {
    if (isOpen) list.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const listening = new AbortController();
    const { signal } = listening;
    const isInside = ({ target }: Event) =>
      target instanceof Node && place.current?.contains(target) === true;
    const press = (event: KeyboardEvent) => {
      if (event.key === " " && !isInside(event)) return setIsOpen(false);
      const step = steps.get(event.key);
      if (event.key !== "Escape" && (step === undefined || !isInside(event))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (step !== undefined) return moveFocus(place.current, step);
      if (isInside(event)) place.current?.querySelector("button")?.focus();
      setIsOpen(false);
    };
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!isInside(event)) setIsOpen(false);
      },
      { signal },
    );
    window.addEventListener("keydown", press, { capture: true, signal });
    return () => listening.abort();
  }, [isOpen]);

  return (
    <div ref={place} data-slot="meat-choice">
      <button
        type="button"
        aria-label={`Change ${name.toLowerCase()}`}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((last) => !last);
          onToggle();
        }}
        className={cn(
          "z-20 border-2 border-dashed border-foreground/35 transition-colors duration-120 hover:border-foreground/70 aria-expanded:border-solid aria-expanded:border-foreground",
          isFlat ? "rounded-xl" : "rounded-2xl",
          box === undefined ? "relative mt-2 min-h-11 px-4 text-ui-md" : "absolute",
        )}
        style={
          box && {
            left: box.left - beside,
            top: box.top - 5,
            width: box.width + 2 * beside,
            height: box.height + beside + 2,
          }
        }
      >
        {box === undefined && name}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={cn(
            "absolute rounded-full bg-primary text-primary-foreground",
            isFlat
              ? "-top-1 -right-2 size-4.5 p-0.5"
              : "-top-2.5 -right-2.5 size-6 p-1 max-[1199px]:-top-1 max-[1199px]:-right-2 max-[1199px]:size-4.5 max-[1199px]:p-0.5",
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={isOpen ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
        </svg>
      </button>
      {isOpen && (
        <ul
          ref={list}
          aria-label="Choose the meat"
          className={cn(
            "added-word absolute z-30 rounded-2xl border border-border bg-card p-1 text-card-foreground shadow-[0_12px_32px_rgb(20_30_50/0.22)]",
            isFlat ? "-inset-x-2.5 flex scroll-mb-22 flex-wrap justify-around" : "w-max",
          )}
          style={{
            left: isFlat ? undefined : Math.min(box?.left ?? 0, furthestLeft),
            top: box === undefined ? "100%" : box.top + box.height + box.below + 8,
          }}
        >
          {choices.map((one) => (
            <li key={one.id} className="shrink-0">
              <button
                type="button"
                aria-pressed={one.id === choice.id}
                onClick={() => {
                  onChoose(one);
                  place.current?.querySelector("button")?.focus({ preventScroll: true });
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full rounded-xl transition-[scale] duration-120 ease-settle hover:bg-secondary/40 active:scale-97 aria-pressed:bg-secondary motion-reduce:active:scale-100 forced-colors:aria-pressed:outline-2",
                  isFlat
                    ? "flex min-h-13 flex-col items-center justify-center px-1.5 max-[389px]:px-1"
                    : "grid h-11 grid-cols-[7.5rem_1fr_1.25rem] items-center gap-x-2 px-3.5 text-left",
                )}
              >
                <MeatSound
                  order={one}
                  voice={voice}
                  className={isFlat ? "text-ui-md" : "text-ui-lead-lg"}
                />
                <span className={isFlat ? "text-[0.8125rem] leading-4.5" : "text-ui-md"}>
                  {one.choice?.name}
                </span>
                {!isFlat && one.id === choice.id && (
                  <svg
                    aria-hidden="true"
                    data-slot="chosen-mark"
                    viewBox="0 0 24 24"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface MeatSoundProps {
  readonly order: ShortOrder;
  readonly voice: Voice;
  readonly className: string;
}

/** The words of an order that name its meat, in the colours of their tones. */
function MeatSound({ order: { choice, lines }, voice, className }: MeatSoundProps) {
  const words = spokenWords(lines[voice].syllables).slice(choice?.from, choice?.to);
  return (
    <span className={cn("font-sound font-semibold", className)}>
      {words.map((word, place) => (
        <span key={place}>
          {place > 0 && " "}
          {word.map(({ soundSpelling, tone }, index) => (
            <span key={index} style={{ color: `var(--tone-${tone})` }}>
              {index > 0 && "-"}
              {soundSpelling}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

function moveFocus(place: HTMLElement | null, step: number): void {
  const buttons = [...(place?.querySelectorAll("button") ?? [])];
  const from = buttons.findIndex((button) => button === document.activeElement);
  buttons[(from + step + buttons.length) % buttons.length]?.focus();
}

const steps: ReadonlyMap<string, number> = new Map([
  ["ArrowDown", 1],
  ["ArrowRight", 1],
  ["ArrowUp", -1],
  ["ArrowLeft", -1],
]);
/** The list begins no further right, in px, so that it stays on the slip. */
const furthestLeft = 90;
