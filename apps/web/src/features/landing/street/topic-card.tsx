import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { cn } from "../../../lib/utils.ts";
import { TopicPicture } from "../../topics/topic-picture.tsx";
import { SayButton } from "./say-button.tsx";
import { saidWith, type StreetTopic, type TopicSamples } from "./street-content.ts";
import type { StreetChoice } from "./street-film.ts";
import { seePhrases, streetWords } from "./street-words.ts";

export interface TopicCardsProps {
  topics: readonly StreetTopic[];
  samples: TopicSamples;
  choice: StreetChoice;
  onSay: (button: HTMLElement) => void;
  onChangeWord: (button: HTMLElement) => void;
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
      const said = line && saidWith(line, choice.isOther);
      const isOut = topic.id !== now;
      return (
        <div key={topic.id} className={cn("topic-card", isOut && "is-out")} inert={isOut}>
          <TopicPicture topic={topic.id} drawing="large" className="topic-picture light" />
          <p className="topic-name">
            <TopicName title={topic.title} isFree={topic.isFree} />
          </p>
          {line !== undefined && said !== undefined && (
            <SayButton
              id={`topic-${topic.id}`}
              line={line}
              said={said}
              onSay={onSay}
              onChangeWord={onChangeWord}
            />
          )}
          <Link to="/topics/$id" params={{ id: topic.id }} className="to-topic">
            {seePhrases(topic.phrases)}
          </Link>
        </div>
      );
    });
}

export interface TopicNameProps {
  title: string;
  isFree: boolean;
}

export function TopicName({ title, isFree }: TopicNameProps) {
  return (
    <span>
      {title}
      {isFree && (
        <>
          &nbsp;<b>{streetWords.free}</b>
        </>
      )}
    </span>
  );
}
