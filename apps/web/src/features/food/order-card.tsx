import { voices, type Dish, type OrderChange, type Voice } from "@streetthai/content";
import { useEffect, useId, useRef } from "react";
import { useVoiced } from "../../components/device-marks.tsx";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { StageChoice } from "../../stage/stage-controls.tsx";
import { meantWords } from "../phrases/word-meanings.ts";
import { orderParts } from "./order-parts.ts";
import { OrderChanges } from "./order-changes.tsx";
import { WhoSaysWhich } from "./who-says-which.tsx";

export interface OrderCardProps {
  readonly dish: Dish;
  readonly changes: readonly OrderChange[];
  readonly change: OrderChange | undefined;
  readonly onChoose: (id: OrderChange["id"] | undefined) => void;
  readonly voice: Voice;
  readonly onVoiceChange: (voice: Voice) => void;
}

/**
 * What a guest is about to ask for, in plain words and with its English: the order, and under it the change that
 * is chosen, which a low phone brings into sight whole, with its button. The polite word and the changes stand here too, because they change what the vendor hears. Very large
 * text takes the room of the frame.
 */
export function OrderCard({
  dish,
  changes,
  change,
  onChoose,
  voice,
  onVoiceChange,
}: OrderCardProps) {
  const heading = useId();
  const voiced = useVoiced();
  const card = useRef<HTMLElement>(null);
  const chosen = change?.id;
  useEffect(() => {
    if (chosen === undefined) return;
    card.current?.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "instant" : "smooth",
    });
  }, [chosen]);
  const order = dish.sentences[voice];
  const { firstRow = order.syllables.length } = orderParts(order);
  const amount = amountOf(order);
  return (
    <div className="@container pt-3.5">
      <section
        ref={card}
        aria-labelledby={heading}
        data-slot="order-card"
        className="scroll-mb-28 flex flex-col gap-2 compact:gap-1 rounded-3xl border border-border bg-card px-4.5 pt-2 pb-3.5 text-card-foreground max-[359px]:px-3.5 @max-[16rem]:border-none @max-[16rem]:bg-transparent @max-[16rem]:px-0"
      >
        <div className="@container flex flex-wrap items-center justify-between gap-x-3">
          <h2 id={heading} className="text-ui-md font-medium">
            Your order
          </h2>
          <StageChoice
            label="Your polite word"
            options={voices.map((value) => ({ value, text: dish.sentences[value].particle }))}
            chosen={voice}
            onChoose={onVoiceChange}
            sound
          />
        </div>
        <WhoSaysWhich
          isShort
          className="-mt-1 compact:-mt-1.5 text-ui-sm text-pretty text-muted-foreground"
        />
        <div>
          <p
            {...voiced}
            className="font-sound text-[1.375rem] leading-7.5 font-semibold compact:text-[1.25rem] compact:leading-7 short:text-[1.125rem] short:leading-6"
          >
            <span className="block">{spelled(order.syllables.slice(0, firstRow))}</span>
            <span className="block">{spelled(order.syllables.slice(firstRow))}</span>
          </p>
          <p className="text-ui-md text-muted-foreground">
            {dish.name}
            {amount !== undefined && `, ${amount}`}
          </p>
        </div>
        {change !== undefined && (
          <div>
            <p
              {...voiced}
              className="font-sound text-[1.375rem] leading-7.5 font-semibold compact:text-[1.25rem] compact:leading-7 short:text-[1.125rem] short:leading-6"
            >
              {spelled(change.lines[voice].syllables)}
            </p>
            <p className="text-ui-md text-muted-foreground">{change.meaning}</p>
          </div>
        )}
        <OrderChanges
          changes={changes}
          chosen={change?.id}
          onChoose={onChoose}
          className="pt-0.5"
        />
      </section>
    </div>
  );
}

type Sentence = Dish["sentences"][Voice];

function spelled(syllables: Sentence["syllables"]): string {
  return syllables
    .map(({ soundSpelling, joinsNext }) => soundSpelling + (joinsNext ? "-" : " "))
    .join("")
    .trimEnd();
}

/** "one plate" or "five sticks", which every order says before the polite word, in either order. */
function amountOf(order: Sentence): string | undefined {
  const words = meantWords(order).map(({ meaning }) => meaning);
  const last = words.slice(-3, -1);
  const count = last.find((word) => counts.has(word));
  const unit = last.find((word) => !counts.has(word));
  if (count === undefined || unit === undefined) return undefined;
  return `${count} ${unit}${count === "one" ? "" : "s"}`;
}

const counts: ReadonlySet<string> = new Set(["one", "two", "three", "four", "five"]);
