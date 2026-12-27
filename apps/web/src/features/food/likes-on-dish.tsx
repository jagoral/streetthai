import { useState } from "react";
import type { Dish } from "@streetthai/content";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import { cn } from "../../lib/utils.ts";
import { FoodLikesLater } from "./food-likes-later.tsx";
import {
  isSamePlate,
  likedPlate,
  likedWithoutLine,
  useFoodLikes,
  type FoodLikes,
  type FoodLikesStore,
} from "./food-likes.ts";
import type { OrderedPlate } from "./use-dish-order.ts";

export interface LikesOnDishProps {
  readonly dish: Dish;
  readonly plate: OrderedPlate;
  readonly store: FoodLikesStore;
  /** Hears new likes, so that the dish opens with them again. */
  readonly onChange: (likes: FoodLikes) => void;
  readonly className?: string;
}

/** Under the buttons of a dish: that it opened with what somebody likes, what it has no line for, and the way to change it for every dish. */
export function LikesOnDish({ dish, plate, store, onChange, className }: LikesOnDishProps) {
  const likes = useFoodLikes(store);
  const shown = useShownInHistory("likes");
  const liked = likedPlate(dish.slug, likes);
  const missing = likedWithoutLine(dish, likes);
  const opensWithNothing = liked.chosen.length === 0 && liked.meat === undefined;
  const [wasOpened, setWasOpened] = useState(false);
  if (!shown.open && !wasOpened && opensWithNothing && missing.length === 0) return null;
  const isSame = isSamePlate(liked, plate);
  return (
    <p
      data-slot="likes-on-dish"
      className={cn("px-4 pt-1.5 text-center text-ui-md text-pretty text-[#112d4e]", className)}
    >
      {!(isSame && opensWithNothing) && (
        <span>{isSame ? "Opened the way you like it." : "Changed for this dish only."}</span>
      )}{" "}
      {isSame && missing.length > 0 && (
        <span>There is no Thai sentence here for {missing.join(" or ")}.</span>
      )}{" "}
      <button
        type="button"
        onClick={() => {
          setWasOpened(true);
          shown.onOpenChange(true);
        }}
        className="relative touch-control font-semibold whitespace-nowrap before:absolute before:inset-x-0 before:-inset-y-2.5 underline underline-offset-4 outline-[#112d4e]"
      >
        Change for all dishes
      </button>
      <FoodLikesLater {...shown} likes={likes} onChange={onChange} />
    </p>
  );
}
