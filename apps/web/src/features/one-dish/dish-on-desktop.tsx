import { useHydrated, useRouteContext } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import { hiddenForFood, useVoiced } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import { ListStage } from "../../stage/list-stage.tsx";
import { StageFrame, largestWords } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { dishListName } from "../food/dish-list-name.ts";
import { LivingPlate } from "../food/living-plate.tsx";
import { NotEverything } from "../food/not-everything.tsx";
import { KeysOnStage } from "../lines/keys-on-stage.tsx";
import { LinesPane } from "../lines/lines-pane.tsx";
import { LargeWords } from "../one-phrase/large-words.tsx";
import { where } from "../three-places/where.ts";
import { DishRows } from "./dish-rows.tsx";
import type { LoadedDish } from "./load-dish.ts";
import { toDishes } from "./to-dishes.ts";
import { useOneDish } from "./use-one-dish.ts";

export interface DishOnDesktopProps {
  loaded: LoadedDish;
}

/** One dish on a laptop, beside the names of all dishes. */
export function DishOnDesktop({ loaded }: DishOnDesktopProps) {
  const { slug } = loaded.dish;
  const { stage } = useRouteContext({ from: "__root__" });
  const [sound, setSound] = useState<StageSound>(silent);
  useEffect(() => {
    stage.lastOpen.set(dishListName, slug);
  }, [slug, stage]);
  return (
    <ListStage
      list={
        <LinesPane
          back={toDishes}
          groups={loaded.menu}
          openId={slug}
          linkOf={(id) => ({ to: where.dish, params: { slug: id } })}
          isPlaying={sound.isPlaying}
          onReplay={sound.toggle}
        />
      }
    >
      <DishOnStage key={slug} loaded={loaded} onSound={setSound} />
    </ListStage>
  );
}

/** What the row of the open dish has to know of its sound. */
interface StageSound {
  readonly isPlaying: boolean;
  readonly toggle: () => void;
}

interface DishOnStageProps {
  loaded: LoadedDish;
  onSound: (sound: StageSound) => void;
}

function DishOnStage({ loaded, onSound }: DishOnStageProps) {
  const { dish } = loaded;
  const { stage } = useRouteContext({ from: "__root__" });
  const window = useStageWindow();
  const voiced = useVoiced();
  const [playsAtOnce] = useState(() => stage.takePlay(dish.slug));
  const { holdOut, label, lineId, meaning, playback, ride, said } = useOneDish(loaded, playsAtOnce);
  const { status, toggle } = playback;
  const { clip } = said.order;
  const { meat } = said.plateOf(dish.slug);
  useStageKeys({ " ": clip === undefined ? undefined : toggle });
  useLayoutEffect(
    () => onSound({ isPlaying: status === "playing", toggle }),
    [onSound, status, toggle],
  );
  return (
    <StageFrame
      controls={
        clip?.source === "preview" && (
          <span className="flex min-h-11 items-center pr-3.5 text-ui-sm text-muted-foreground">
            AI voice
          </span>
        )
      }
      className="pb-10"
    >
      <div data-settled={useHydrated()} className={cn("wrap-anywhere", hiddenForFood)}>
        <div className="flex items-center gap-6">
          <LivingPlate
            dish={dish}
            chosen={usualWishes}
            {...(meat !== undefined && { meat })}
            className="size-31"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-ui-title text-balance">{said.name}</h2>
            <p
              data-slot="dish-description"
              className="max-w-160 pt-1 text-ui-lead text-pretty text-muted-foreground"
            >
              {said.description}
            </p>
          </div>
        </div>
        <section aria-labelledby="your-order">
          <h3 id="your-order" className="pt-7 text-ui-sm text-muted-foreground">
            Your order
          </h3>
          <p className="text-ui-xl text-balance">{meaning}</p>
          <div {...voiced}>
            <LargeWords
              line={said.order}
              ride={ride}
              largest={Math.min(largestWords(window).largest, 72) * window.scale}
              className="pt-6"
            />
          </div>
        </section>
        <KeysOnStage
          label={label}
          playback={playback}
          ride={ride}
          hasClip={clip !== undefined}
          onShow={holdOut}
        />
        <NotEverything className="max-w-190 pt-6" />
        <DishRows dish={dish} said={said} lineId={lineId} isOnStage onChange={playback.stop} />
      </div>
    </StageFrame>
  );
}

const silent: StageSound = { isPlaying: false, toggle() {} };
const usualWishes = [] as const;
