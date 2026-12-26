import { useState, type Ref } from "react";
import { Toggle } from "../../components/ui/toggle.tsx";
import { keepFocus } from "../../stage/stage-keys.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";

export interface WordSwitchProps {
  isOn: boolean;
  onSwitch: () => void;
  ref?: Ref<HTMLButtonElement> | undefined;
}

/** Shows or hides the meaning of each word under the large line of a stage. The key W does the same. */
export function WordSwitch({ isOn, onSwitch, ref }: WordSwitchProps) {
  return (
    <Toggle
      ref={ref}
      data-option=""
      aria-keyshortcuts="w"
      title="W"
      pressed={isOn}
      onPressedChange={onSwitch}
      onMouseDown={keepFocus}
      className="h-11 shrink-0 rounded-full bg-card px-3.5 text-ui-md snug:px-4.5 font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 aria-pressed:bg-secondary aria-pressed:hover:bg-secondary motion-reduce:active:scale-100"
    >
      Word meanings
    </Toggle>
  );
}

/** Whether the meanings show, the same on every stage until the app is loaded again. */
export function useWordSwitch(memory: Pick<StageMemory, "wordByWord">, beforeSwitch: () => void) {
  const [isOn, setIsOn] = useState(memory.wordByWord);
  return {
    isOn,
    onSwitch() {
      beforeSwitch();
      memory.wordByWord = !isOn;
      setIsOn(!isOn);
    },
  };
}
