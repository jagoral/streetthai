import { useRef, type KeyboardEvent } from "react";
import { cn } from "../../../lib/utils.ts";
import type { StreetTopic, TopicSamples } from "./street-content.ts";
import { lightLabel, streetWords } from "./street-words.ts";

export interface TopicLightsProps {
  topics: readonly StreetTopic[];
  samples: TopicSamples;
  chosen: number;
  onChoose: (at: number) => void;
  onSay: (at: number) => void;
}

/** One button for each light. The Tab key reaches the chosen one, and the arrow keys go along the string. */
export function TopicLights({ topics, samples, chosen, onChoose, onSay }: TopicLightsProps) {
  const string = useRef<HTMLDivElement>(null);

  function goAlong(event: KeyboardEvent): void {
    const to = nextLight(event.key, chosen, topics.length);
    if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    onChoose(to);
    string.current?.querySelectorAll<HTMLElement>(".bulb")[to]?.focus({ preventScroll: true });
  }

  return (
    <div
      ref={string}
      id="street-bulbs"
      role="toolbar"
      aria-label={streetWords.lights.string}
      onKeyDown={goAlong}
    >
      {topics.map((topic, index) => (
        <button
          key={topic.id}
          type="button"
          className={cn("bulb", topic.isFree && "is-free")}
          data-at={index}
          tabIndex={index === chosen ? undefined : -1}
          aria-pressed={index === chosen}
          aria-label={lightLabel(topic, samples.get(topic.id)?.meaning)}
          onPointerMove={({ pointerType }) => {
            if (pointerType === "mouse" && index !== chosen) onChoose(index);
          }}
          onClick={() => onSay(index)}
        />
      ))}
      <span className="free-mark" aria-hidden="true">
        {streetWords.free}
      </span>
    </div>
  );
}

function nextLight(key: string, at: number, count: number): number | undefined {
  if (key === "ArrowRight") return Math.min(at + 1, count - 1);
  if (key === "ArrowLeft") return Math.max(at - 1, 0);
  if (key === "Home") return 0;
  return key === "End" ? count - 1 : undefined;
}
