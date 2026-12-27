import { useState } from "react";
import type { OrderSound } from "./use-order-sound.ts";

/** An order that the Learner says from memory: its words are hidden until each sentence is said. */
export interface FromMemory {
  /** Whether the words of a sentence are still hidden. */
  readonly isAsking: boolean;
  readonly isHidden: (place: number) => boolean;
  /** Hides the words of every sentence, or shows them all again. */
  readonly toggle: () => void;
}

/** Shows the words of a sentence as soon as it sounds. Another order shows its words, because nobody knows it yet. */
export function useFromMemory(names: readonly string[], sound: OrderSound): FromMemory {
  const order = names.join(" ");
  const [asked, setAsked] = useState<AskedOrder>({ order, hidden: [] });
  const hidden = asked.order === order ? asked.hidden : [];
  const said = names[sound.at];
  const left = sound.saysAll ? [] : hidden.filter((name) => name !== said);
  if (sound.clip.status === "playing" && left.length < hidden.length)
    setAsked({ order, hidden: left });
  const isAsking = hidden.length > 0;
  return {
    isAsking,
    isHidden: (place) => hidden.some((name) => name === names[place]),
    toggle() {
      sound.stop();
      sound.heardAll();
      setAsked({ order, hidden: isAsking ? [] : names });
    },
  };
}

interface AskedOrder {
  readonly order: string;
  /** The names of the sentences whose words are hidden. */
  readonly hidden: readonly string[];
}
