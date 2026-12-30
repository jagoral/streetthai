import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { cn } from "../../../lib/utils.ts";
import { TopicPicture } from "../../topics/topic-picture.tsx";
import { SayButton, type SayButtonProps } from "./say-button.tsx";
import { saidWith, type StreetTopic, type TopicSamples } from "./street-content.ts";
import type { StreetChoice } from "./street-film.ts";
import { seePhrases, streetWords, trialWords } from "./street-words.ts";

export interface TopicCardsProps {
  topics: readonly StreetTopic[];
  samples: TopicSamples;
  choice: StreetChoice;
  onSay: (button: HTMLElement) => void;
  onChangeWord: SayButtonProps["onChangeWord"];
}

/** The chosen Topic, and the one before it while it fades away. */
export function TopicCards({ topics, samples, choice, onSay, onChangeWord }: TopicCardsProps) {
  const now = topics[choice.topicAt]?.id;
  const [{ shown, before }, setSeen] = useState({ shown: now, before: now });
  if (shown !== now) setSeen({ shown: now, before: shown });
  return topics
    .filter(({ id }) => id === now || id === before)
    .map((topic) => {
      const line = samples.get(topic.id);
      const said = line && saidWith(line, choice.voice);
      const isOut = topic.id !== now;
      return (
        <div key={topic.id} className={cn("topic-card", isOut && "is-out")} inert={isOut}>
          <TopicPicture topic={topic.id} drawing="large" className="topic-picture light" />
          <div className="topic-about">
            <p className="topic-name">{topic.title}</p>
            <Link to="/topics/$id" params={{ id: topic.id }} className="to-topic">
              {seePhrases(topic)}
            </Link>
            <p className={cn("topic-access", !topic.isFree && "is-included")}>
              {topic.isFree ? streetWords.list.free : trialWords}
            </p>
          </div>
          {line !== undefined && said !== undefined && (
            <SayButton
              id={`topic-${topic.id}`}
              line={line}
              said={said}
              onSay={onSay}
              onChangeWord={onChangeWord}
            />
          )}
        </div>
      );
    });
}
