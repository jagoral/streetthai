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

/** One button for each light. The film listens to the arrow keys, which go along the string. */
export function TopicLights({ topics, samples, chosen, onChoose, onSay }: TopicLightsProps) {
  return (
    <div id="street-bulbs" role="toolbar" aria-label={streetWords.lights.string}>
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
