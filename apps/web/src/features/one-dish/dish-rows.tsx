import type { Dish } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import type { DishOrder } from "../food/use-dish-order.ts";
import { adviceOf, TasteAdvice, TasteLine } from "../food/taste-line.tsx";
import { LearnItNext } from "../lines/learn-it-next.tsx";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { OtherRow } from "../one-phrase/other-row.tsx";
import { PlacePart } from "../three-places/place-parts.tsx";
import { where } from "../three-places/where.ts";
import { beforeAndAfter } from "./dish-words-here.ts";
import { SwapChoice } from "./swap-choice.tsx";

export interface DishRowsProps {
  dish: Dish;
  said: DishOrder;
  lineId: string;
  /** Whether it stands on a laptop. */
  isOnStage?: boolean;
  /** Hears that another order was chosen. */
  onChange: () => void;
}

/** What somebody can do with the order of a dish, and what they say around it. */
export function DishRows({ dish, said, lineId, isOnStage = false, onChange }: DishRowsProps) {
  const { content, db } = useRouteContext({ from: "__root__" });
  const voice = useLearnerVoice(db);
  const { choice, choices, choose } = said;
  const around = beforeAndAfter(dish).flatMap(
    (id) => content.phrases.find((phrase) => phrase.id === id) ?? [],
  );
  const { slug, note } = dish;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 pt-3.5">
        {choice !== undefined && (
          <SwapChoice
            choices={choices}
            choice={choice}
            voice={voice}
            isOnStage={isOnStage}
            onChoose={(next) => {
              onChange();
              choose(next);
            }}
          />
        )}
        {said.order.clip !== undefined && (
          <LearnItNext key={lineId} id={lineId} className="min-w-0 flex-[0_1_auto]" />
        )}
      </div>
      <PlacePart title="Before and after">
        {around.map(({ id, meaning }) => (
          <OtherRow
            key={id}
            name={`around/${id}`}
            from={said.name}
            way={{ to: where.phrase, params: { id } }}
          >
            {meaning}
          </OtherRow>
        ))}
      </PlacePart>
      <div className="flex flex-col gap-1 pt-4">
        <TasteLine slug={slug} className="text-ui-note" />
        {note !== undefined && <p className="text-ui-note text-pretty">{note}</p>}
        <TasteAdvice sentences={adviceOf(slug, said)} className="text-ui-note" />
      </div>
    </>
  );
}
