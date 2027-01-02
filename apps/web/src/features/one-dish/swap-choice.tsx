import type { ShortOrder, Voice } from "@streetthai/content";
import { spokenWords } from "@streetthai/ui";
import { useState } from "react";
import { Tick } from "../../components/tick.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTrigger,
} from "../../components/ui/bottom-sheet.tsx";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover.tsx";
import { edgePillClassName } from "../lines/edge-pill.ts";
import { SoundsInRow } from "../lines/sounds-in-row.tsx";
import { swapName } from "./dish-words-here.ts";

export interface SwapChoiceProps {
  choices: readonly ShortOrder[];
  choice: ShortOrder;
  voice: Voice;
  /** Whether it stands on a laptop, where the choice opens beside the button. */
  isOnStage?: boolean;
  onChoose: (order: ShortOrder) => void;
}

/** What else a dish can be ordered with. It closes with a choice, so that the whole order is in sight again. */
export function SwapChoice({ isOnStage = false, ...list }: SwapChoiceProps) {
  const [isOpen, setIsOpen] = useState(false);
  const name = swapName(list.choice);
  const close = () => setIsOpen(false);
  if (isOnStage)
    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger className={edgePillClassName}>{name}</PopoverTrigger>
        <PopoverContent
          align="start"
          className="max-h-(--available-height) w-88 overflow-y-auto p-2 pt-3"
        >
          <PopoverTitle className="px-3 pb-1 text-ui-sm text-muted-foreground">{name}</PopoverTitle>
          <Choices {...list} onClose={close} />
        </PopoverContent>
      </Popover>
    );
  return (
    <BottomSheet open={isOpen} onOpenChange={setIsOpen}>
      <BottomSheetTrigger className={edgePillClassName}>{name}</BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader title={name} />
        <div className="px-1 @min-[320px]:px-3">
          <Choices {...list} onClose={close} />
        </div>
      </BottomSheetContent>
    </BottomSheet>
  );
}

interface ChoicesProps extends Omit<SwapChoiceProps, "isOnStage"> {
  onClose: () => void;
}

function Choices({ choices, choice, voice, onChoose, onClose }: ChoicesProps) {
  return (
    <ul aria-label="Order it with">
      {choices.map((one) => (
        <li key={one.id}>
          <button
            type="button"
            aria-pressed={one.id === choice.id}
            onClick={() => {
              onChoose(one);
              onClose();
            }}
            className="flex min-h-15 w-full items-center gap-3.5 rounded-2xl px-3 py-1.5 text-left transition-colors duration-120 ease-settle select-none hover:bg-foreground/4 active:bg-foreground/6 aria-pressed:bg-secondary/60"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-ui-lead">{one.choice?.name}</span>
              <SoundsInRow syllables={soundsOf(one, voice)} />
            </span>
            {one.id === choice.id && <Tick className="size-5.5 shrink-0" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The words of an order that name what is in it. A plain dish has none. */
function soundsOf({ choice, lines }: ShortOrder, voice: Voice) {
  return spokenWords(lines[voice].syllables).slice(choice?.from, choice?.to).flat();
}
