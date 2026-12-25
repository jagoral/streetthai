import type { Clip, PhraseLine } from "@streetthai/content";
import { wordByWordGap, wordByWordLengths, wordByWordSize } from "@streetthai/ui";
import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ClipPart } from "../../audio/part-player.ts";
import { TextRuler } from "../../components/text-ruler.tsx";
import { ToneSyllable, type ToneGaps } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { meantWords, type MeantWord } from "./word-meanings.ts";

export interface WordByWordRowProps {
  line: PhraseLine;
  /** Plays the part of the clip that says the tapped word. */
  audio: AudioPlayer;
  /** Keeps whether the row is open, while the app is. */
  memory: StageMemory;
  /** The row that opens it. It gets what the button needs. */
  className: string;
  icon: ReactNode;
}

/**
 * The first row of More: it opens in place and shows each word of the phrase over its meaning. A tap on
 * a word plays it when the clip has been timed. A line without Word Meanings has no row.
 */
export function WordByWordRow({ line, audio, memory, className, icon }: WordByWordRowProps) {
  const [isOpen, setIsOpen] = useState(memory.wordByWord);
  const words = useMemo(() => meantWords(line), [line]);
  const id = useId();
  if (words.length === 0) return null;

  return (
    <div className="shrink-0">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => {
          memory.wordByWord = !isOpen;
          setIsOpen(!isOpen);
        }}
        className={cn("w-full", className)}
      >
        {icon}
        <span className="min-w-0 flex-1">Word by word</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={cn(
            "size-4.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-settle motion-reduce:transition-none",
            isOpen && "-scale-y-100",
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M7 10l5 5 5-5" />
        </svg>
      </button>
      <div
        id={id}
        inert={!isOpen}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-settle motion-reduce:transition-none",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <Words words={words} clip={line.clip} audio={audio} />
        </div>
      </div>
    </div>
  );
}

interface WordsProps {
  words: readonly MeantWord[];
  clip: Clip | undefined;
  audio: AudioPlayer;
}

function Words({ words, clip, audio }: WordsProps) {
  const space = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [meanings, setMeanings] = useState<readonly number[]>([]);
  const texts = useMemo(() => words.map(({ meaning }) => meaning), [words]);
  const syllables = words.flatMap((word) => word.syllables);
  const size = wordByWordLengths(wordByWordSize({ syllables, meanings, width }));
  const gaps: ToneGaps = { word: wordByWordGap / size.word, join: joinGap };

  useLayoutEffect(() => {
    const element = space.current;
    if (element === null) return;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="px-4 pt-1.5 pb-2 @min-[320px]:px-6">
      <div ref={space} className="relative">
        <TextRuler texts={texts} className={meaningType} onWidths={setMeanings} />
        <ul
          aria-label="Word by word"
          className="flex flex-wrap items-start gap-y-3 font-sound font-semibold"
          style={{
            columnGap: wordByWordGap,
            fontSize: size.word,
            lineHeight: `${size.wordLineHeight}px`,
          }}
        >
          {words.map((word) => {
            const part = partOf(clip, word);
            const drawn = (
              <>
                <span className="flex">
                  {word.syllables.map((syllable, index) => (
                    <ToneSyllable
                      key={index}
                      syllable={syllable}
                      joinsPrevious={index > 0}
                      size={size}
                      gaps={gaps}
                      ride={undefined}
                      isFirst={false}
                    />
                  ))}
                </span>
                <span className={cn("block font-interface text-foreground", meaningType)}>
                  {word.meaning}
                </span>
              </>
            );
            return (
              <li key={word.from}>
                {part === undefined || clip === undefined ? (
                  drawn
                ) : (
                  <button
                    type="button"
                    onClick={() => audio.playPart(clip.url, part)}
                    className="block rounded-lg text-left select-none transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
                  >
                    {drawn}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

const meaningType = "text-ui-xs font-normal";
const joinGap = 0.215;

/** When the clip says a word, or nothing when nobody has timed the clip. */
function partOf(clip: Clip | undefined, { from, syllables }: MeantWord): ClipPart | undefined {
  const start = clip?.timing?.starts[from];
  const end = clip?.timing?.ends[from + syllables.length - 1];
  return start === undefined || end === undefined ? undefined : { from: start, to: end };
}
