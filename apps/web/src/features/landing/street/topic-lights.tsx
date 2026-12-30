import { cn } from "../../../lib/utils.ts";
import type { StreetTopic, TopicSamples } from "./street-content.ts";
import { lightLabel, streetWords } from "./street-words.ts";

export interface TopicLightsProps {
  topics: readonly StreetTopic[];
  samples: TopicSamples;
  chosen: number;
  onSay: (at: number) => void;
}

/** One button for each light. The film listens to the mouse and the arrow keys. */
export function TopicLights({ topics, samples, chosen, onSay }: TopicLightsProps) {
  const name = topics[chosen]?.title;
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
          onClick={() => onSay(index)}
        />
      ))}
      <span className="lamp-name" aria-hidden="true">
        {name}
      </span>
      <span className="free-mark" aria-hidden="true">
        {streetWords.free}
        <span className="free-name">: {name}</span>
      </span>
    </div>
  );
}
