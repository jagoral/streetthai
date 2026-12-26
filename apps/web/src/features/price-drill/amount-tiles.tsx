import { CloseIcon } from "../../components/close-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { Baht } from "./baht.tsx";
import { formatBaht } from "./price-format.ts";

export interface AmountTilesProps {
  label: string;
  options: readonly number[];
  answer: number;
  pick: number | undefined;
  /** Whether the amounts are dim because the price was not heard yet. */
  isWaiting: boolean;
  onPick: (amount: number) => void;
}

/** The amounts to pick from on a phone, two in a row, or one when the text is very large. */
export function AmountTiles({ label, options, answer, pick, isWaiting, onPick }: AmountTilesProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid shrink-0 gap-3 pb-5 @min-[260px]:grid-cols-2"
    >
      {options.map((amount) => (
        <AmountTile
          key={amount}
          amount={amount}
          state={tileState(amount, answer, pick, isWaiting)}
          onPick={() => onPick(amount)}
        />
      ))}
    </div>
  );
}

type TileState = keyof typeof tileStates;

interface AmountTileProps {
  amount: number;
  state: TileState;
  onPick: () => void;
}

function AmountTile({ amount, state, onPick }: AmountTileProps) {
  const { spoken, look } = tileStates[state];
  const isLong = formatBaht(amount).length > 5;
  return (
    <button
      type="button"
      data-result={state}
      aria-label={`${amount} baht${spoken}`}
      aria-disabled={state !== "live"}
      onClick={state === "live" ? onPick : undefined}
      className={cn(
        "relative flex min-h-23 min-w-0 scroll-mt-4 scroll-mb-40 items-center rounded-[1.625rem] py-4 pr-2 pl-5 text-left transition-[background-color,color,opacity,scale] duration-200 ease-settle select-none forced-colors:outline-1",
        look,
      )}
    >
      <span
        className={cn(
          "text-[2rem] leading-11 font-medium tracking-[-0.03em] whitespace-nowrap",
          !isLong && "@min-[300px]:text-[2.5rem]",
        )}
      >
        <Baht amount={amount} />
      </span>
      {state === "right" && (
        <span className="absolute top-3 right-3 @max-[16.9rem]:top-1.5 @max-[16.9rem]:right-1.5 flex size-6.5 items-center justify-center rounded-full bg-primary text-primary-foreground motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-settle motion-safe:fade-in-0 motion-safe:zoom-in-50">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
      {state === "picked" && (
        <CloseIcon className="absolute top-3 right-3 @max-[16.9rem]:top-1.5 @max-[16.9rem]:right-1.5 size-5 text-muted-foreground" />
      )}
    </button>
  );
}

function tileState(
  amount: number,
  answer: number,
  pick: number | undefined,
  isWaiting: boolean,
): TileState {
  if (pick === undefined) return isWaiting ? "dim" : "live";
  if (amount === answer) return "right";
  return amount === pick ? "picked" : "out";
}

const tileStates = {
  dim: { spoken: "", look: "bg-card text-card-foreground opacity-45" },
  live: {
    spoken: "",
    look: "bg-card text-card-foreground active:scale-98 active:bg-muted motion-reduce:active:scale-100",
  },
  right: { spoken: ", correct answer", look: "bg-secondary text-secondary-foreground" },
  picked: { spoken: ", your answer", look: "bg-card text-card-foreground" },
  out: { spoken: "", look: "bg-card text-muted-foreground" },
} as const;
