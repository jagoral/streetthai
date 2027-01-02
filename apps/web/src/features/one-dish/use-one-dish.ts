import { useRouteContext } from "@tanstack/react-router";
import { useState } from "react";
import { useSlower } from "../../audio/slower-store.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { foodMemoryOf } from "../food/food-memory.ts";
import { useDishOrder, type DishOrder } from "../food/use-dish-order.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { useShow } from "../lines/show-line.tsx";
import { asSentence, lineOfOrder } from "./dish-words-here.ts";
import type { LoadedDish } from "./load-dish.ts";

/** The order of an open dish, and what its keys do. */
export interface OneDish {
  readonly said: DishOrder;
  /** What the order means, as a sentence. */
  readonly meaning: string;
  /** The line that a talk brings with "Learn it next". */
  readonly lineId: string;
  readonly label: string;
  readonly playback: ClipPlayback;
  readonly ride: BallRide;
  readonly holdOut: (button: HTMLElement) => void;
}

/** With `playsAtOnce` the order plays as the page opens. */
export function useOneDish({ dish, changes, short }: LoadedDish, playsAtOnce = false): OneDish {
  const { audio, db, food, slower } = useRouteContext({ from: "__root__" });
  const voice = useLearnerVoice(db);
  const said = useDishOrder({ dish, changes, short }, voice, foodMemoryOf(food));
  const isSlower = useSlower(slower);
  const show = useShow();
  const { order } = said;
  const meaning = asSentence(said.says);
  const url = order.clip?.url;
  const [firstUrl] = useState(url);
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: playsAtOnce && url !== undefined && url === firstUrl,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line: order, carry: audio });
  const lineId = lineOfOrder(dish.slug, said.choice ?? short?.orders[0]);
  return {
    said,
    meaning,
    lineId,
    label: `Play: ${meaning}`,
    playback,
    ride,
    holdOut(button) {
      playback.stop();
      show({ id: lineId, meaning, heard: order }, button);
    },
  };
}
