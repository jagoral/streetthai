import type { Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { memo, useEffect, useRef, useState } from "react";
import { TopicPicture } from "../../topics/topic-picture.tsx";
import { English } from "./say-button.tsx";
import { SpokenLine } from "./spoken-line.tsx";
import { saidWith, type StreetTopic, type TopicSamples } from "./street-content.ts";
import { countPhrases, streetWords, typeset, type countedWords } from "./street-words.ts";

export interface TopicListProps {
  topics: readonly StreetTopic[];
  samples: TopicSamples;
  voice: Voice | undefined;
  /** Whether the app draws the page itself. The browser then finds the old place in the full list. */
  isLive: boolean;
  words: ReturnType<typeof countedWords>;
  onSay: (button: HTMLElement) => void;
}

export function TopicList({ topics, samples, voice, isLive, words, onSay }: TopicListProps) {
  const [list, isNear] = useIsNear(isLive);
  const groups = [
    { name: "free", heading: streetWords.list.free, own: topics.filter(({ isFree }) => isFree) },
    { name: "pass", heading: words.withPass, own: topics.filter(({ isFree }) => !isFree) },
  ];
  return (
    <section id="street-topics" ref={list} aria-labelledby="all-topics">
      <h2 id="all-topics" className="title" tabIndex={-1}>
        {words.all}
      </h2>
      <p className="aside">{streetWords.list.how}</p>
      {groups.map(({ name, heading, own }) => (
        <div key={name} className="topic-group" data-group={name}>
          <h3 id={`topics-${name}`}>{heading}</h3>
          <ul aria-labelledby={`topics-${name}`}>
            {own.map((topic) => (
              <TopicRow
                key={topic.id}
                topic={topic}
                line={samples.get(topic.id)}
                voice={voice}
                isNear={isNear}
                onSay={onSay}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

interface TopicRowProps extends Pick<TopicListProps, "voice" | "onSay"> {
  topic: StreetTopic;
  line: ReturnType<TopicSamples["get"]>;
  isNear: boolean;
}

/** Only the rows that change are drawn again, so a tap on a light above costs little. */
const TopicRow = memo(function TopicRow({ topic, line, voice, isNear, onSay }: TopicRowProps) {
  return (
    <li className="topic-row">
      {isNear ? (
        <TopicPicture topic={topic.id} drawing="small" className="topic-picture" />
      ) : (
        <i className="topic-picture" />
      )}
      {line !== undefined && (
        <div className="say">
          <button
            type="button"
            className="say-it"
            aria-label={`Hear “${typeset(line.meaning)}”`}
            onClick={({ currentTarget }) => onSay(currentTarget)}
          />
          <English meaning={line.meaning} />
          {isNear && (
            <SpokenLine id={`topic-${topic.id}`} said={saidWith(line, voice)} hasMeanings={false} />
          )}
        </div>
      )}
      <p className="about">
        <Link to="/topics/$id" params={{ id: topic.id }}>
          {topic.title}
        </Link>
        <span>{countPhrases(topic.phrases)}</span>
      </p>
    </li>
  );
});

function useIsNear(isLive: boolean) {
  const list = useRef<HTMLElement>(null);
  const [isNear, setIsNear] = useState(isLive);
  const [isFull] = useState(isLive);
  useEffect(() => {
    if (isFull || list.current === null) return undefined;
    const watch = new IntersectionObserver(
      (seen) => {
        if (!seen.some(({ isIntersecting }) => isIntersecting)) return;
        watch.disconnect();
        setIsNear(true);
      },
      { rootMargin: "150% 0px" },
    );
    watch.observe(list.current);
    return () => watch.disconnect();
  }, [isFull]);
  return [list, isNear] as const;
}
