import { lazy, Suspense, useEffect, useState } from "react";
import type { FoodLikesSheetProps } from "./food-likes-sheet.tsx";

/**
 * The list of what a Learner likes, with code that Food does not wait for. It comes as soon as the page can be used,
 * so that the list opens at once.
 */
export function FoodLikesLater(props: FoodLikesSheetProps) {
  const [wasOpen, setWasOpen] = useState(props.open);
  if (props.open && !wasOpen) setWasOpen(true);
  useEffect(() => {
    loadSheet().catch(() => undefined);
  }, []);
  if (!wasOpen) return null;
  return (
    <Suspense>
      <FoodLikesSheet {...props} />
    </Suspense>
  );
}

const loadSheet = () => import("./food-likes-sheet.tsx");
const FoodLikesSheet = lazy(async () => ({ default: (await loadSheet()).FoodLikesSheet }));
