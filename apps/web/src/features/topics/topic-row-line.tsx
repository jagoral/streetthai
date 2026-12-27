import type { TopicSummary, Voice } from "@streetthai/content";
import { Tick } from "../../components/tick.tsx";
import { LineStrokes, type StrokeLook } from "./line-strokes.tsx";
import type { TopicProgress } from "./opened-phrases.ts";
import { phrasesIn } from "./topic-words.ts";

export interface TopicRowLineProps {
  topic: TopicSummary;
  voice: Voice;
  progress: TopicProgress;
  /** The name under which the strokes travel to the next screen. */
  tune?: string;
}

/**
 * The second line of a Topic in a list: the strokes of its best-known line and, once the Learner has begun
 * the Topic, how many of its phrases are done, or that it is finished. The strokes give a little room for
 * that. The name of the row says it too.
 */
export function TopicRowLine({ topic, voice, progress, tune }: TopicRowLineProps) {
  const strokes = topic.bestKnown.strokes[voice];
  const count = strokes.length;
  const line = <LineStrokes strokes={strokes} look={rowStrokes} {...(tune && { tune })} />;
  if (progress.done === 0) return line;
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span
        className="min-w-0 grow"
        style={{ flexBasis: `min(${count * 17 - 6}px, 100%)`, maxWidth: count * 30 - 6 }}
      >
        {line}
      </span>
      <span
        data-slot="topic-progress"
        className="flex items-center gap-0.5 text-ui-sm leading-4.5 font-normal whitespace-nowrap text-foreground @max-[16rem]:whitespace-normal"
      >
        {progress.isFinished ? (
          <>
            <Tick className="-ml-0.5 size-4 shrink-0 @max-[16rem]:hidden" />
            Finished
          </>
        ) : (
          `${progress.done} of ${phrasesIn(topic)} so far`
        )}
      </span>
    </span>
  );
}

const rowStrokes: StrokeLook = { length: 19, gap: 11, line: 5, high: 11 };
