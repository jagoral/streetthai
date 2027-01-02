import type { LineWord, WordLine } from "@streetthai/content";
import { Fragment, useCallback, useEffect, useMemo, useRef } from "react";
import { cn } from "../../lib/utils.ts";
import { differingWords, lineOfWords, nameOf } from "./line-part.ts";
import { TalkIcon } from "./talk-icon.tsx";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useSpokenParts, type SpokenPart } from "./use-spoken-parts.ts";

export interface PairedLine {
  /** Whose word it is, such as "She brought" or "You ordered". */
  readonly label: string;
  /** The whole line. The pair shows only the words in which the two differ. */
  readonly line: WordLine;
}

export interface WordPairProps {
  /** What the other person said or did. It stands on a white card, as everything that is heard. */
  theirs: PairedLine;
  /** What the Learner said. It stands on the ground. */
  own: PairedLine;
  voice: TalkVoice;
  /** Called once, when both have sounded, or could not, or a tap has played one of them instead. */
  onHeard?: () => void;
}

/** Two words that somebody could mix up, side by side. Both sound once, one after the other, and each again by a tap. */
export function WordPair({ theirs, own, voice, onHeard = ignore }: WordPairProps) {
  const pair = useMemo(() => [pairedWord(theirs, own), pairedWord(own, theirs)], [own, theirs]);
  const { sounding, say } = useSpokenParts(voice);
  const over = useRef(onHeard);
  const first = useRef<readonly SpokenPart[] | undefined>(pair.map(({ part }) => part));
  const finish = useCallback(() => {
    if (first.current === undefined) return;
    first.current = undefined;
    over.current();
  }, []);

  useEffect(() => {
    over.current = onHeard;
  }, [onHeard]);

  useEffect(() => {
    if (first.current !== undefined) say(first.current, finish);
  }, [finish, say]);

  return (
    <div data-slot="word-pair" className="@container -mx-3">
      <div className="grid grid-cols-[1fr_26px_1fr] items-center @max-[15rem]:grid-cols-1">
        {pair.map((word, place) => (
          <Fragment key={word.label}>
            {place > 0 && (
              <TalkIcon
                name="arrow"
                className="size-5.5 justify-self-center text-muted-foreground @max-[15rem]:my-1 @max-[15rem]:rotate-90"
              />
            )}
            <WordButton
              {...word}
              isHeard={place === 0}
              sounds={sounding === word.part}
              onPress={() => say([word.part], finish)}
            />
          </Fragment>
        ))}
      </div>
    </div>
  );
}

interface PairedWord {
  readonly label: string;
  readonly part: SpokenPart;
  readonly shown: WordLine;
  readonly name: string;
  readonly meaning: string | undefined;
}

interface WordButtonProps extends PairedWord {
  isHeard: boolean;
  sounds: boolean;
  onPress: () => void;
}

function WordButton({ label, shown, name, meaning, isHeard, sounds, onPress }: WordButtonProps) {
  return (
    <button
      type="button"
      aria-label={name}
      data-sounds={sounds ? "" : undefined}
      onClick={onPress}
      className={cn(
        "min-w-0 rounded-[22px] p-3 text-left touch-control transition-[scale] duration-120 ease-settle active:scale-96 data-sounds:scale-104 motion-reduce:active:scale-100 motion-reduce:data-sounds:scale-100",
        isHeard && "bg-card text-card-foreground",
      )}
    >
      <span className="block pb-1 text-ui-note text-muted-foreground">{label}</span>
      <TalkWords line={shown} largest={34} least={22} />
      {meaning !== undefined && <span className="block text-ui-lead">{meaning}</span>}
    </button>
  );
}

function pairedWord({ label, line }: PairedLine, { line: other }: PairedLine): PairedWord {
  const words = differingWords(line, other);
  const from = words[0]?.from ?? 0;
  const to = from + words.reduce((sum, { syllables }) => sum + syllables.length, 0);
  const meanings = words.flatMap(({ meaning }) => (meaning === undefined ? [] : [meaning]));
  const meaning = meanings.length === 0 ? undefined : meanings.join(" ");
  return {
    label,
    part: { line, from, to },
    shown: lineOfWords(line, words),
    name: `${label}: ${words.map((word: LineWord) => nameOf(word, word.meaning)).join(", ")}`,
    meaning,
  };
}

function ignore(): void {}
