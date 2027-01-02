import { useRouteContext } from "@tanstack/react-router";
import { EarlyTapSound, useEarlyTap } from "../../audio/early-tap-sound.tsx";
import { ByWidth } from "../../stage/by-width.tsx";
import { useLearner, useLearnerVoiceChoice } from "../learner/use-learner-voice.ts";
import { DishDesktop } from "./dish-desktop.tsx";
import { dishListName } from "./dish-list-name.ts";
import { DishScreen } from "./dish-screen.tsx";
import type { DishSearch } from "./dish-way-back.ts";
import { foodMemoryOf } from "./food-memory.ts";
import type { FoodPlace } from "./food-place.ts";
import type { LoadedDish } from "./load-dish.ts";

export interface DishPageProps {
  loaded: LoadedDish;
  /** Where the dish was opened. Back leads there. */
  search?: DishSearch;
  place?: FoodPlace | undefined;
}

/** The page of a dish on a phone and on a laptop. */
export function DishPage({ loaded, search = {}, place }: DishPageProps) {
  const { dish, changes, short, dishes } = loaded;
  const { audio, db, food, listScroll, slower, stage } = useRouteContext({ from: "__root__" });
  const { voice } = useLearnerVoiceChoice(db);
  const learner = useLearner(db);
  useEarlyTap(learner.isKnown ? learner.voice !== undefined : undefined);
  const memory = foodMemoryOf(food);
  const onBack = () => listScroll.returnTo(search.list ?? dishListName);
  const order = { search, place, dish, changes, short, audio, slower, voice, onBack };
  return (
    <>
      <EarlyTapSound />
      <ByWidth
        phone={<DishScreen key={dish.slug} {...order} food={memory} />}
        desktop={<DishDesktop {...order} dishes={dishes} memory={stage} food={memory} />}
      />
    </>
  );
}
