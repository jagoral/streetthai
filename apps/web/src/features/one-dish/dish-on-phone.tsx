import { useHydrated, useRouteContext } from "@tanstack/react-router";
import { useEffect } from "react";
import { hiddenForFood, useVoiced } from "../../components/device-marks.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { cn } from "../../lib/utils.ts";
import { dishListName } from "../food/dish-list-name.ts";
import { LivingPlate } from "../food/living-plate.tsx";
import { NotEverything } from "../food/not-everything.tsx";
import { ThreeKeys, useKeysInPage } from "../lines/three-keys.tsx";
import { LargeWords } from "../one-phrase/large-words.tsx";
import { usePlaceOnPage } from "../three-places/use-place-on-page.ts";
import { WayBack, placeTitleClassName } from "../three-places/place-parts.tsx";
import { toDishes } from "./to-dishes.ts";
import { DishRows } from "./dish-rows.tsx";
import type { LoadedDish } from "./load-dish.ts";
import { useOneDish } from "./use-one-dish.ts";

export interface DishOnPhoneProps {
  loaded: LoadedDish;
}

/**
 * One dish on a phone: what somebody says comes first. The whole order stands over the keys, and with large text the
 * keys stand under it in the page.
 */
export function DishOnPhone({ loaded }: DishOnPhoneProps) {
  const { dish } = loaded;
  const { slug } = dish;
  const { stage } = useRouteContext({ from: "__root__" });
  const { holdOut, label, lineId, meaning, playback, ride, said } = useOneDish(loaded);
  const isInPage = useKeysInPage();
  const voiced = useVoiced();
  const { meat } = said.plateOf(slug);
  usePlaceOnPage();
  useEffect(() => {
    stage.lastOpen.set(dishListName, slug);
  }, [slug, stage]);
  const keys = (
    <ThreeKeys label={label} playback={playback} ride={ride} onShow={holdOut} isInPage={isInPage} />
  );
  return (
    <main
      data-slot="one-dish"
      className="flex min-h-dvh flex-col bg-background compact:[--talk-largest-in-rows:25] pt-[env(safe-area-inset-top,0px)] text-foreground wrap-anywhere"
    >
      <div
        data-settled={useHydrated()}
        className={cn(
          "@container/dish flex flex-1 flex-col pr-[max(24px,env(safe-area-inset-right,0px))] pb-6 pl-[max(24px,env(safe-area-inset-left,0px))]",
          hiddenForFood,
        )}
      >
        <WayBack
          to={toDishes}
          note={said.order.clip?.source === "preview" ? "AI voice" : undefined}
        />
        <div className="flex items-center gap-4 @max-[14rem]/dish:flex-wrap">
          <LivingPlate
            dish={dish}
            chosen={usualWishes}
            {...(meat !== undefined && { meat })}
            className={cn("size-31 compact:size-23", isInPage && "size-16 compact:size-16")}
          />
          <div className="min-w-0 flex-1">
            <h1 tabIndex={-1} className={cn(placeTitleClassName, "compact:text-[1.625rem]")}>
              {said.name}
            </h1>
            {!isInPage && <Inside>{said.description}</Inside>}
          </div>
        </div>
        {isInPage && <Inside>{said.description}</Inside>}
        <section aria-labelledby="your-order">
          <h2 id="your-order" className="pt-5 text-ui-note text-muted-foreground compact:pt-3">
            Your order
          </h2>
          <p className="text-ui-lead-lg font-medium text-balance">{meaning}</p>
          <div {...voiced}>
            <LargeWords line={said.order} ride={ride} largest={38} className="pt-2.5" />
          </div>
          <ClipError playback={playback} className="pt-1 text-left" />
        </section>
        <NotEverything className="pt-4 compact:pt-2.5" />
        {isInPage && keys}
        <DishRows dish={dish} said={said} lineId={lineId} onChange={playback.stop} />
      </div>
      {!isInPage && keys}
    </main>
  );
}

interface InsideProps {
  children: string;
}

/** What is in the dish. */
function Inside({ children }: InsideProps) {
  return (
    <p
      data-slot="dish-description"
      className="pt-0.5 text-ui-note text-pretty text-muted-foreground"
    >
      {children}
    </p>
  );
}

const usualWishes = [] as const;
