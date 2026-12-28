import { orderChanges, type Dish, type OrderChangeId } from "@streetthai/content";
import { Fragment, useState } from "react";
import {
  afterEverywhere,
  inWords,
  plateIn,
  useFoodMemory,
  type FoodMemoryStore,
} from "./food-memory.ts";
import { everywhereWishes } from "./every-dish.ts";
import { WishButton } from "./wish-button.tsx";

export interface EveryDishWishesProps {
  readonly dishes: readonly Pick<Dish, "slug" | "name">[];
  readonly store: FoodMemoryStore;
}

/**
 * On Food, and nowhere else: what somebody asks for in every dish that has the sentence. It is one line, whose button
 * opens the wishes, and names the dishes that get them. A wish is what the Learner says, and never a promise about the food.
 */
export function EveryDishWishes({ dishes, store }: EveryDishWishesProps) {
  const memory = useFoodMemory(store);
  const [isOpen, setIsOpen] = useState(false);
  const { everywhere } = memory;
  const hasNone = everywhere.length === 0;
  const opens = isOpen ? "Close" : hasNone ? "Choose" : "Change";
  const dishesWith = (id: OrderChangeId) =>
    dishes.filter(({ slug }) => plateIn(memory, slug).chosen.includes(id));
  return (
    <div data-slot="every-dish-wishes" className="lg:max-w-240 lg:pt-1">
      <div className="flex flex-wrap items-start justify-between gap-x-3 lg:justify-start lg:gap-x-5">
        <p className="min-w-0 flex-1 basis-40 py-2.5 text-ui-lead text-pretty wrap-anywhere lg:flex-initial lg:basis-auto lg:text-ui-lead-lg grand:text-[1.4375rem] grand:leading-7.75">
          {hasNone ? (
            "Something you want in every dish?"
          ) : (
            <>
              You ask for:{" "}
              {everywhere.map((id, index) => {
                const count = dishesWith(id).length;
                return (
                  <Fragment key={id}>
                    {index > 0 && ", "}
                    <span className="font-semibold">{inWords([id])}</span> in {count}
                    {index === 0 && (count === 1 ? " dish" : " dishes")}
                  </Fragment>
                );
              })}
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
        <div className="added-word mb-3 rounded-3xl bg-card p-3.5 max-[359px]:p-2.5 lg:w-fit lg:p-5">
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
                className="border-[1.5px] border-border bg-background text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              />
            ))}
          </div>
          {everywhere.length > 0 && (
            <dl className="flex max-w-150 flex-col gap-1.5 pt-3 text-ui-md text-pretty">
              {everywhere.map((id) => (
                <div key={id} data-slot="wish-dishes">
                  <dt className="inline font-semibold">{orderChanges[id]}: </dt>
                  <dd className="inline">
                    {dishesWith(id)
                      .map(({ name }) => name)
                      .join(", ")}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className="max-w-150 pt-2.5 text-ui-sm text-pretty text-muted-foreground lg:text-ui-md">
            Only dishes with a Thai sentence for it get the wish. To leave it out of one dish, open
            that dish.
          </p>
        </div>
      )}
    </div>
  );
}
