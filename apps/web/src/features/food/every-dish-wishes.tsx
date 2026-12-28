import { orderChanges } from "@streetthai/content";
import { useState } from "react";
import {
  afterEverywhere,
  everywhereWishes,
  inWords,
  useFoodMemory,
  type FoodMemoryStore,
} from "./food-memory.ts";
import { WishButton } from "./wish-button.tsx";

export interface EveryDishWishesProps {
  readonly store: FoodMemoryStore;
}

/**
 * On Food, and nowhere else: what somebody asks for in every dish that has the sentence. It is one line, whose button
 * opens the wishes. A wish is what the Learner says, and never a promise about the food.
 */
export function EveryDishWishes({ store }: EveryDishWishesProps) {
  const memory = useFoodMemory(store);
  const [isOpen, setIsOpen] = useState(false);
  const { everywhere } = memory;
  const hasNone = everywhere.length === 0;
  const opens = isOpen ? "Close" : hasNone ? "Choose" : "Change";
  return (
    <div data-slot="every-dish-wishes" className="lg:max-w-240 lg:pt-1">
      <div className="flex flex-wrap items-start justify-between gap-x-3 lg:justify-start lg:gap-x-5">
        <p className="min-w-0 flex-1 basis-40 py-2.5 text-ui-lead text-pretty wrap-anywhere lg:flex-initial lg:basis-auto lg:text-ui-lead-lg grand:text-[1.4375rem] grand:leading-7.75">
          {hasNone ? (
            "Something you want in every dish?"
          ) : (
            <>
              Where it fits, you ask for:{" "}
              <span className="font-semibold">{inWords(everywhere)}</span>
            </>
          )}
        </p>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`${opens} the wishes for every dish`}
          onClick={() => setIsOpen((last) => !last)}
          className="min-h-11 min-w-11 shrink-0 text-ui-md font-medium underline underline-offset-4 touch-control lg:text-ui-lead"
        >
          {opens}
        </button>
      </div>
      {isOpen && (
        <div className="added-word pt-1 pb-2">
          <div
            role="group"
            aria-label="Ask for it in every dish"
            className="flex flex-wrap gap-1.5 lg:gap-2"
          >
            {everywhereWishes.map((id) => (
              <WishButton
                key={id}
                name={orderChanges[id]}
                isOn={everywhere.includes(id)}
                onPress={() => store.set(afterEverywhere(store.get(), id))}
                className="border-[1.5px] border-border bg-card text-card-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              />
            ))}
          </div>
          <p className="max-w-150 pt-2.5 text-ui-sm text-pretty text-muted-foreground lg:text-ui-md">
            Each dish has them on when you open it, where a sentence fits. You can take one out of a
            single dish there.
          </p>
        </div>
      )}
    </div>
  );
}
