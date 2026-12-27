import type { Clip, PhraseLine, VendorLine } from "@streetthai/content";
import { wordByWordGap, wordByWordLengths, wordByWordSize } from "@streetthai/ui";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { ClipPart } from "../../audio/part-player.ts";
import { TextRuler } from "../../components/text-ruler.tsx";
import {
  RidingBall,
  ToneSyllable,
  toneLineStyle,
  type ToneGaps,
} from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { StageLine } from "./stage-cards.tsx";
import { meantWords, type MeantWord } from "./word-meanings.ts";
import { wordPart } from "./word-part.ts";

export interface WordByWordRowProps {
  line: PhraseLine | VendorLine;
  /** Whose line it is and what it means, where a screen has more than one. It names the words. */
  label?: LineLabel | undefined;
  /** Plays the part of the clip that says the tapped word. */
  audio: AudioPlayer;
  /** Keeps whether the row is open, while the app is. */
  memory: StageMemory;
  /** The row that opens it. It gets what the button needs. */
  className: string;
  icon: ReactNode;
}

export interface LineLabel {
  readonly who: StageLine["who"];
  readonly meaning: string;
}

/**
 * The first row of More: it opens in place and shows each word of the line over its meaning. A tap on
 * a word plays it when the clip has been timed. A line without Word Meanings has no row.
 */
export function WordByWordRow({ line, label, audio, memory, className, icon }: WordByWordRowProps) {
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
        <span className="min-w-0 flex-1">Hear each word</span>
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
          {label !== undefined && (
            <p
              aria-hidden="true"
              className="flex flex-wrap items-baseline gap-x-3 px-4 pt-0.5 pb-3.5 @min-[320px]:px-6"
            >
              <span className="text-ui-sm text-muted-foreground">{label.who}</span>
              <span className="text-ui-md">{label.meaning}</span>
            </p>
          )}
          <Words
            words={words}
            clip={line.clip}
            audio={audio}
            name={label === undefined ? "Hear each word" : `${label.who}: ${label.meaning}`}
          />
        </div>
      </div>
    </div>
  );
}

export interface WordsProps {
  words: readonly MeantWord[];
  clip: Clip | undefined;
  audio: Pick<AudioPlayer, "playPart">;
  /** What a screen reader calls the list of words. */
  name: string;
  /** The ball of the whole line, which rides these strokes. */
  ride?: BallRide | undefined;
  /** The syllable that starts a row of its own, such as the number after the name of a dish. */
  newRowAt?: number | undefined;
  className?: string;
}

export function Words({ words, clip, audio, name, ride, newRowAt, className }: WordsProps) {
  const space = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [meanings, setMeanings] = useState<readonly number[]>([]);
  const isLesson = ride !== undefined;
  const texts = useMemo(() => words.map(({ meaning }) => meaning), [words]);
  const [lit, setLit] = useState<Lit>();
  const rows = useMemo(() => inRows(words, newRowAt), [words, newRowAt]);
  const largest = Math.min(
    ...rows.map((row) => {
      const from = words.findIndex((first) => first === row[0]);
      return wordByWordSize({
        syllables: row.flatMap(({ syllables }) => syllables),
        meanings: meanings
          .slice(from, from + row.length)
          .map((meaning) => (isLesson ? Math.max(fingerWidth, meaning) : meaning)),
        width,
      });
    }),
  );
  const size = { ...wordByWordLengths(largest), ...(ride !== undefined && ballOf(largest)) };
  const gaps: ToneGaps = { word: wordByWordGap / size.word, join: joinGap };

  useEffect(() => {
    if (lit === undefined) return undefined;
    const timer = setTimeout(() => setLit(undefined), lit.milliseconds);
    return () => clearTimeout(timer);
  }, [lit]);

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
    <div className={cn("px-4 pt-1.5 pb-5 @min-[320px]:px-6", className)}>
      <div ref={space} className="relative">
        <TextRuler texts={texts} className={meaningType} onWidths={setMeanings} />
        <div ref={ride?.phrase} data-ride={ride?.phase} className="relative">
          <div
            className="flex flex-col gap-y-7 font-sound font-semibold"
            style={toneLineStyle(size, gaps)}
          >
            {rows.map((row) => (
              <ul
                key={row[0]?.from}
                aria-label={name}
                className="flex flex-wrap items-start gap-y-7"
                style={{ columnGap: wordByWordGap }}
              >
                {row.map((word) => {
                  const part = wordPart(clip, word);
                  const drawn = (
                    <>
                      <span className="flex flex-wrap gap-y-2">
                        {word.syllables.map((syllable, index) => (
                          <ToneSyllable
                            key={index}
                            syllable={syllable}
                            joinsPrevious={index > 0}
                            size={size}
                            gaps={gaps}
                            ride={ride}
                            isFirst={ride !== undefined && word.from === 0 && index === 0}
                          />
                        ))}
                      </span>
                      <span
                        data-slot={isLesson ? "word-meaning" : undefined}
                        className={cn(
                          "block text-center font-interface text-foreground",
                          meaningType,
                        )}
                      >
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
                          data-lit={lit?.from === word.from}
                          onClick={() => {
                            setLit({ from: word.from, milliseconds: litFor(part) });
                            audio.playPart(clip.url, part);
                          }}
                          className={cn(
                            isLesson && "min-w-11",
                            "block rounded-sm text-left select-none transition-[scale,background-color,box-shadow] data-[lit=true]:bg-secondary data-[lit=true]:shadow-[0_0_0_0.3125rem_var(--secondary)] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100",
                          )}
                        >
                          {drawn}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
          {ride !== undefined && <RidingBall ride={ride} size={size} />}
        </div>
      </div>
    </div>
  );
}

const meaningType = "text-ui-xs font-normal";
const joinGap = 0.215;

function inRows(words: readonly MeantWord[], newRowAt: number | undefined) {
  if (newRowAt === undefined) return [words];
  return [
    words.filter(({ from }) => from < newRowAt),
    words.filter(({ from }) => from >= newRowAt),
  ];
}

/** The ball over words this small. It stays under the letters and over the meanings. */
function ballOf(word: number) {
  return { ball: Math.round(word * 0.6), ballEdge: 3 };
}

/** The word that sounds alone, which stands on a tint for as long as it does. */
interface Lit {
  readonly from: number;
  readonly milliseconds: number;
}

function litFor({ from, to }: ClipPart): number {
  return Math.max(shortestLight, (to - from) * 1000);
}

const shortestLight = 600;
/** The least width of a word that a finger can tap, in px. */
const fingerWidth = 44;
