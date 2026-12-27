import { useShownInHistory } from "../../lib/shown-in-history.ts";
import { cn } from "../../lib/utils.ts";
import { FoodLikesLater } from "./food-likes-later.tsx";
import { likedPlate, useFoodLikes, type FoodLikes, type FoodLikesStore } from "./food-likes.ts";
import type { OrderedPlate } from "./use-dish-order.ts";

export interface LikesOnDishProps {
  readonly slug: string;
  readonly plate: OrderedPlate;
  readonly store: FoodLikesStore;
  /** Hears new likes, so that the dish opens with them again. */
  readonly onChange: (likes: FoodLikes) => void;
  readonly className?: string;
}

/** Under the buttons of a dish that opens with something chosen: why, and the way to change it for every dish. */
export function LikesOnDish({ slug, plate, store, onChange, className }: LikesOnDishProps) {
  const likes = useFoodLikes(store);
  const shown = useShownInHistory("likes");
  const liked = likedPlate(slug, likes);
  if (!shown.open && liked.chosen.length === 0 && liked.meat === undefined) return null;
  const isSame =
    liked.meat === plate.meat &&
    liked.chosen.length === plate.chosen.length &&
    liked.chosen.every((id) => plate.chosen.includes(id));
  return (
    <p
      data-slot="likes-on-dish"
      className={cn("px-4 text-center text-ui-md text-[#112d4e]", className)}
    >
      <span>{isSame ? "Opened the way you like it." : "Changed for this order only."}</span>{" "}
      <button
        type="button"
        aria-label="Change what you like"
        onClick={() => shown.onOpenChange(true)}
        className="min-h-11 font-semibold underline underline-offset-4 outline-[#112d4e]"
      >
        Change
      </button>
      <FoodLikesLater {...shown} likes={likes} onChange={onChange} />
    </p>
  );
}
