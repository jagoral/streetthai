import { Dialog } from "@base-ui/react/dialog";
import {
  lineWords,
  politeWords,
  voices,
  type ContentCatalog,
  type TopicPhrase,
  type Voice,
} from "@streetthai/content";
import { lineSize } from "@streetthai/ui";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetTitle,
} from "../../components/ui/bottom-sheet.tsx";
import { DesktopWindow } from "../../components/ui/desktop-window.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { WordRow } from "../../stage/stage-words.tsx";
import { wordPart } from "../phrases/word-part.ts";

export interface PoliteQuestionSheetProps {
  open: boolean;
  audio: AudioPlayer;
  clock: Pick<Clock, "sleep">;
  content: Pick<ContentCatalog, "topics" | "getPhrase">;
  onChoose: (voice: Voice) => void;
}

/**
 * The question for the polite word over a page: a sheet on a phone and a window on a desktop. It stays until one
 * of the two is chosen, and neither is marked before. A tap says the word, saves it at once and marks it. The
 * sheet closes a moment later, sound or not, so that the Learner sees what they chose and can still take the
 * other one. Then the focus goes to the line.
 */
export function PoliteQuestionSheet({
  open: isAsked,
  audio,
  clock,
  content,
  onChoose,
}: PoliteQuestionSheetProps) {
  const [choice, setChoice] = useState<Choice | undefined>(undefined);
  const [seen, setSeen] = useState<Choice | undefined>(undefined);
  useEffect(() => {
    if (choice === undefined) return;
    void clock.sleep(timeToSee).then(() => setSeen(choice));
  }, [choice, clock]);
  const open = isAsked || choice !== seen;
  const isDesktop = useIsDesktop();
  const heading = useRef<HTMLHeadingElement>(null);
  const say = usePoliteSounds({ audio, content });
  const cards = (
    <PoliteCards
      isWide={isDesktop}
      chosen={choice?.voice}
      onChoose={(voice) => {
        say(voice);
        onChoose(voice);
        setChoice({ voice });
      }}
    />
  );
  if (!isDesktop)
    return (
      <BottomSheet open={open}>
        <BottomSheetContent stays initialFocus={heading} finalFocus={ownLine}>
          <div className="px-6">
            <BottomSheetTitle ref={heading} tabIndex={-1} className="text-ui-lg outline-none">
              {title}
            </BottomSheetTitle>
            <BottomSheetDescription className="pt-1 text-ui-md">
              <WhyPoliteWord />
            </BottomSheetDescription>
            {cards}
          </div>
        </BottomSheetContent>
      </BottomSheet>
    );
  return (
    <DesktopWindow
      open={open}
      initialFocus={heading}
      finalFocus={ownLine}
      className="px-8 pt-7 pb-8"
    >
      <Dialog.Title ref={heading} tabIndex={-1} className="text-ui-heading outline-none">
        {title}
      </Dialog.Title>
      <Dialog.Description className="pt-1.5 text-ui-md leading-6 text-muted-foreground">
        <WhyPoliteWord />
      </Dialog.Description>
      {cards}
    </DesktopWindow>
  );
}

const title = "Choose your polite word";
/** How long the chosen word stays in sight, in ms. */
const timeToSee = 1500;

/** One tap. A tap on the same word again is another one, and starts the time again. */
interface Choice {
  readonly voice: Voice;
}

interface PoliteCardsProps {
  isWide: boolean;
  chosen: Voice | undefined;
  onChoose: (voice: Voice) => void;
}

function PoliteCards({ isWide, chosen, onChoose }: PoliteCardsProps) {
  return (
    <div
      role="group"
      aria-label={title}
      className="-mx-1.5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-2.5 pt-5 lg:gap-3"
    >
      {voices.map((voice) => (
        <button
          key={voice}
          type="button"
          data-option=""
          aria-label={politeWords[voice].syllable.soundSpelling}
          aria-pressed={voice === chosen}
          onClick={() => onChoose(voice)}
          className="relative h-38 rounded-[1.625rem] bg-muted px-6 pt-4 text-left transition-[scale] duration-120 ease-settle active:scale-97 motion-reduce:active:scale-100 lg:h-44 lg:px-7 lg:pt-5 forced-colors:border"
        >
          <span aria-hidden="true" className="block">
            <WordRow
              syllables={[politeWords[voice].syllable]}
              size={lineSize(isWide ? largeWord : smallWord)}
            />
          </span>
          <ChoiceMark isChosen={voice === chosen} />
        </button>
      ))}
      <p role="status" className="sr-only">
        {chosen !== undefined && `You chose ${politeWords[chosen].syllable.soundSpelling}.`}
      </p>
    </div>
  );
}

interface ChoiceMarkProps {
  isChosen: boolean;
}

/** An empty circle, or one with a tick. */
function ChoiceMark({ isChosen }: ChoiceMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="absolute right-4.5 bottom-4.5 size-6"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" strokeWidth="1.75" className="opacity-45" />
      <g
        className={cn(
          "origin-center transition-[scale,opacity] duration-180 ease-settle motion-reduce:transition-none",
          isChosen ? "scale-100 opacity-100" : "scale-50 opacity-0",
        )}
      >
        <circle cx="12" cy="12" r="11" fill="currentColor" stroke="none" />
        <path d="M7.2 12.4l3.2 3.2 6.4-6.8" strokeWidth="2.25" className="stroke-muted" />
      </g>
    </svg>
  );
}

const smallWord = 40;
const largeWord = 50;

function WhyPoliteWord() {
  return (
    <>
      It ends a polite sentence. Men usually say <PoliteSound voice="male" /> and women{" "}
      <PoliteSound voice="female" />. You can change it later in Settings.
    </>
  );
}

interface PoliteSoundProps {
  voice: Voice;
}

function PoliteSound({ voice }: PoliteSoundProps) {
  return (
    <span className="font-sound font-semibold text-foreground">
      {politeWords[voice].syllable.soundSpelling}
    </span>
  );
}

/** Says a polite word alone, as the first phrase of the library ends. Its clips load before the tap. */
function usePoliteSounds({
  audio,
  content,
}: Pick<PoliteQuestionSheetProps, "audio" | "content">): (voice: Voice) => void {
  const phrase = useRef<Promise<TopicPhrase | undefined>>(undefined);
  useEffect(() => {
    void phraseWithBoth(phrase, content).then((card) => {
      for (const voice of voices) {
        const url = card?.lines[voice].clip?.url;
        if (url !== undefined) void audio.load(url);
      }
    });
  }, [audio, content]);
  return (voice) =>
    void phraseWithBoth(phrase, content).then((card) => {
      const line = card?.lines[voice];
      const word = line && lineWords(line).at(-1);
      const part = word && wordPart(line.clip, word);
      if (line?.clip !== undefined && part !== undefined) audio.playPart(line.clip.url, part);
    });
}

function phraseWithBoth(
  loading: RefObject<Promise<TopicPhrase | undefined> | undefined>,
  content: PoliteQuestionSheetProps["content"],
): Promise<TopicPhrase | undefined> {
  const first = content.topics[0]?.scenes[0]?.phrases[0];
  loading.current ??=
    first === undefined
      ? Promise.resolve(undefined)
      : content.getPhrase(first.id).catch(() => undefined);
  return loading.current;
}

/** The title of the line that the page shows, or its Play where the title cannot take the focus. */
function ownLine(): HTMLElement | null {
  const places = [...document.querySelectorAll<HTMLElement>(`${titles}, ${plays}`)];
  const inSight = places.filter(
    (place) => place.checkVisibility() && place.closest("[inert]") === null,
  );
  return inSight.find((place) => place.matches(titles)) ?? inSight[0] ?? null;
}

const titles = 'main h1[tabindex="-1"]';
const plays = 'main button[aria-label^="Play"]';
