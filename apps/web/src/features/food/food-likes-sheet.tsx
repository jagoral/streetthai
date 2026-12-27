import { Dialog } from "@base-ui/react/dialog";
import { orderChanges } from "@streetthai/content";
import { useEffect, useState, type ReactNode } from "react";
import { iconButtonClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
} from "../../components/ui/bottom-sheet.tsx";
import { DesktopWindow } from "../../components/ui/desktop-window.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import {
  afterMeat,
  foodLikesTitle,
  afterTaste,
  afterWish,
  hasLikes,
  likedMeats,
  likedWishes,
  meatIds,
  noLikes,
  type FoodLikes,
} from "./food-likes.ts";
import { NotEverything } from "./not-everything.tsx";
import { tasteChoices } from "./taste-choice.ts";
import { Chili } from "./taste-marks.tsx";

export interface FoodLikesSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly likes: FoodLikes;
  readonly onChange: (likes: FoodLikes) => void;
}

/**
 * What a Learner likes, chosen once: the taste that Food opens with, the meat, and what they ask for
 * with every dish that has the line. A sheet on a phone and a window on a desktop. It asks only what somebody
 * likes, never what they cannot eat. It is closed in its first render, so that it also moves in the first time.
 */
export function FoodLikesSheet({ open, onOpenChange, likes, onChange }: FoodLikesSheetProps) {
  const isDesktop = useIsDesktop();
  const [isThere, setIsThere] = useState(false);
  useEffect(() => setIsThere(true), []);
  const shown = { open: open && isThere, onOpenChange };
  const content = (
    <div className="flex flex-col gap-5 px-6 pt-2 max-[359px]:px-4 lg:gap-6">
      <p className="text-ui-md text-pretty">
        Choose once. Food then opens this way, where a dish allows it. You can still change every
        order.
      </p>
      <Group title="Which dishes do you like?">
        {tasteChoices.map(({ id, name }) => (
          <Choice
            key={id}
            isOn={likes.tastes.includes(id)}
            onPress={() => onChange(afterTaste(likes, id))}
          >
            {id === "spicy" && <Chili className="size-4.5" />}
            {name}
          </Choice>
        ))}
      </Group>
      <Group
        title="Which meat do you like?"
        note="Pad kra pao opens with it. If other dishes usually have it, they come first."
      >
        {meatIds.map((id) => (
          <Choice key={id} isOn={likes.meat === id} onPress={() => onChange(afterMeat(likes, id))}>
            {likedMeats[id]}
          </Choice>
        ))}
      </Group>
      <Group title="What do you like to ask for?">
        {likedWishes.map((id) => (
          <Choice
            key={id}
            isOn={likes.wishes.includes(id)}
            onPress={() => onChange(afterWish(likes, id))}
          >
            {orderChanges[id]}
          </Choice>
        ))}
      </Group>
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="min-h-13 flex-1 rounded-full bg-primary px-6 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-97 motion-reduce:active:scale-100 forced-colors:border"
        >
          Done
        </button>
        {hasLikes(likes) && (
          <button
            type="button"
            onClick={() => onChange(noLikes)}
            className="min-h-13 rounded-full px-4 text-ui-md font-medium underline underline-offset-4"
          >
            Clear all
          </button>
        )}
      </div>
      <NotEverything />
    </div>
  );
  if (isDesktop)
    return (
      <DesktopWindow {...shown} className="w-150 pt-4 pb-7">
        <div className="flex items-center justify-between gap-3 pr-3 pl-6">
          <Dialog.Title className="text-ui-heading">{foodLikesTitle}</Dialog.Title>
          <Dialog.Close aria-label="Close" className={cn(iconButtonClassName, "hover:bg-muted")}>
            <CloseIcon className="size-5.5" />
          </Dialog.Close>
        </div>
        {content}
      </DesktopWindow>
    );
  return (
    <BottomSheet {...shown}>
      <BottomSheetContent>
        <BottomSheetHeader title={foodLikesTitle} />
        {content}
      </BottomSheetContent>
    </BottomSheet>
  );
}

interface GroupProps {
  readonly title: string;
  /** What a choice does, where it is not the same for every dish. */
  readonly note?: string;
  readonly children: ReactNode;
}

function Group({ title, note, children }: GroupProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="pb-2 text-ui-md font-semibold lg:text-ui-lead">{title}</legend>
      {note !== undefined && <p className="-mt-1 pb-2 text-ui-md text-pretty">{note}</p>}
      <div className="flex flex-wrap gap-2 max-[429px]:gap-1.5">{children}</div>
    </fieldset>
  );
}

interface ChoiceProps {
  readonly isOn: boolean;
  readonly onPress: () => void;
  readonly children: ReactNode;
}

function Choice({ isOn, onPress, children }: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onPress}
      className="flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-border bg-card px-4 text-ui-md font-medium text-card-foreground transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 motion-reduce:active:scale-100 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground forced-colors:aria-pressed:outline-2 max-[429px]:px-3.5 max-[339px]:px-3 lg:px-5"
    >
      {children}
    </button>
  );
}
