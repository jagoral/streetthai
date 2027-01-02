import type { WordLine } from "@streetthai/content";
import { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { StreetPicture, type StreetPictureName } from "../street-pictures/street-picture.tsx";
import { LinePlay } from "./line-play.tsx";
import { NoSound } from "./no-sound.tsx";
import { heardType } from "./talk-classes.ts";
import { TalkIcon } from "./talk-icon.tsx";
import type { TalkVoice } from "./talk-voice.ts";
import { TalkWords } from "./talk-words.tsx";
import { useLineVoice, type LineEnd, type Saying } from "./use-line-voice.ts";
import { VoiceWave } from "./voice-wave.tsx";

export interface Speaker {
  /** Missing for somebody whom the Learner only hears. */
  readonly picture?: Extract<StreetPictureName, `profiles/${string}`>;
  readonly name: string;
  /** Who it is in a few words, such as "from work". */
  readonly role?: string;
}

export interface SpeakerCardProps {
  speaker: Speaker;
  /** What they say, in the voice of the speaker. Another line opens the card anew. */
  line: WordLine;
  meaning: string;
  /** What they say right before it, in the same breath. Play says all of it. */
  before?: readonly SaidBefore[];
  /** What others said right before, where the page tells it in a sentence. It sounds once, when the card opens. */
  others?: readonly WordLine[];
  voice: TalkVoice;
  /** Shows the English at once, for a line that is new. Otherwise "In English" opens it. */
  isInEnglish: boolean;
  /** Says "AI voice" beside the name where the clip is one. Only the first card of a visit says so. */
  isFirstOfVisit: boolean;
  /** True while the Learner speaks. The voice then stops at once. */
  isHushed: boolean;
  /** The card points up to their thing in the picture: 0 is the left edge of the screen, and 1 the right one. */
  pointsTo: number;
  /** Opens the card without a sound, as when somebody comes back to it. Play says the line. */
  isSilentAtFirst?: boolean;
  /** While this is true the voice is still to come. */
  isWaiting?: boolean;
  /** "Slower, please." in the Learner's voice. Without it the line is only said slower. */
  slowerPlease?: WordLine | undefined;
  /**
   * What the small button brings: the English, or only the words by sound, where the English would give an answer away.
   * A voice that did not come leaves the same behind.
   */
  reveals?: "english" | "writing";
  /** On a low phone with answers under it: no picture, and the small buttons stand in the row of the voice. */
  isSmall?: boolean;
  /** Called each time the voice is over, also when it did not load, so that the talk never waits for it. */
  onHeard?: (end: LineEnd) => void;
}

export interface SaidBefore {
  readonly line: WordLine;
  readonly meaning: string;
}

/** What somebody in the street says: their picture and name, the sound, and ways to hear it slower and to read it. */
export function SpeakerCard(props: SpeakerCardProps) {
  return <OpenCard key={props.line.clip?.url ?? props.line.thai} {...props} />;
}

function OpenCard({
  speaker,
  line,
  meaning,
  before = nothing,
  others = nobody,
  voice,
  isInEnglish,
  isFirstOfVisit,
  isHushed,
  pointsTo,
  isSilentAtFirst = false,
  isWaiting = false,
  slowerPlease,
  reveals = "english",
  isSmall = false,
  onHeard = ignore,
}: SpeakerCardProps) {
  const all = [...before.map((one) => one.line), line];
  const sayAll = (speed: Saying["speed"]) => all.map((one) => ({ line: one, speed }));
  const fromOthers = others.map((one) => ({ line: one, speed: "usual" }) as const);
  const said = useLineVoice({
    line,
    voice,
    first: isSilentAtFirst ? [] : [...fromOthers, ...sayAll("usual")],
    isHushed,
    isWaiting,
    onOver: onHeard,
  });
  const [hasAsked, setHasAsked] = useState(false);
  const [hasSlowed, setHasSlowed] = useState(false);
  const english = useRef<HTMLParagraphElement>(null);
  const onlyWrites = reveals === "writing";
  const isLeft = hasAsked || said.hasFailed;
  const isOpen = isInEnglish || (isLeft && !onlyWrites);
  const isWritten = voice.isWritten || (isLeft && onlyWrites);
  const hasMore = onlyWrites ? !isWritten : !isOpen;
  const canSlow = !voice.isOff && (!said.hasFailed || hasSlowed);

  useEffect(() => {
    if (hasAsked) english.current?.focus({ preventScroll: true });
  }, [hasAsked]);

  function saySlower() {
    setHasSlowed(true);
    said.say([
      ...(slowerPlease === undefined ? [] : [{ line: slowerPlease, speed: "usual" } as const]),
      ...sayAll("slow"),
    ]);
  }

  function play() {
    if (said.isPlaying || before.length === 0) said.toggle();
    else said.say(sayAll("usual"));
  }

  useStageKeys({ p: voice.isOff ? undefined : play });

  const revealButton = hasMore && (
    <button type="button" onClick={() => setHasAsked(true)} className={chipClassName}>
      {!onlyWrites ? "In English" : isOpen ? "In Thai" : "Show it"}
    </button>
  );
  const name = (
    <p className="flex flex-wrap gap-x-2 text-ui-note">
      <span className="min-w-0 font-medium wrap-anywhere">{speaker.name}</span>
      <span className="text-muted-foreground">
        {isFirstOfVisit && line.clip?.source === "preview" ? "AI voice" : speaker.role}
      </span>
    </p>
  );

  return (
    <section
      tabIndex={-1}
      aria-label={speaker.name}
      data-slot="speaker-card"
      className={cn(
        "relative mx-3 rounded-[26px] bg-card p-3.5 text-card-foreground outline-none [--background:var(--card)]",
        isSmall && "py-2",
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 30 15"
        className="absolute -top-3.25 -ml-2.25 h-3.75 w-7.5 fill-card lg:hidden"
        style={{ left: `${Math.min(0.88, Math.max(0.12, pointsTo)) * 100}%` }}
      >
        <path d="M0 15C3 12 5 7 7 1Q9 -1 10 1C14 8 20 14 30 15Z" />
      </svg>
      {isSmall && name}
      <div className={cn("flex items-center", isSmall ? "gap-2" : "gap-3")}>
        {!isSmall && speaker.picture !== undefined && (
          <StreetPicture name={speaker.picture} format="round-56" className="size-12" />
        )}
        <div className="min-w-0 flex-1">
          {!isSmall && name}
          {said.hasFailed && <NoSound />}
          {isWritten ? (
            <div className="pt-1">
              {before.map((one) => (
                <TalkWords key={one.line.thai} line={one.line} largest={28} least={19} />
              ))}
              <TalkWords line={line} ride={said.ride} largest={28} least={19} />
            </div>
          ) : (
            !said.hasFailed && (
              <VoiceWave
                line={line}
                isPlaying={said.isPlaying}
                clipTime={said.clipTime}
                clock={voice.clock}
              />
            )
          )}
        </div>
        {isSmall && revealButton}
        {isSmall && canSlow && (
          <button
            type="button"
            aria-label="Slower, please"
            onClick={saySlower}
            className={cn(chipClassName, "size-11 shrink-0 px-0")}
          >
            <TalkIcon name="slower" className="size-5" />
          </button>
        )}
        {!voice.isOff && <LinePlay isPlaying={said.isPlaying} onPress={play} surface="card" />}
      </div>
      {isOpen && (
        <p
          ref={english}
          tabIndex={-1}
          data-slot="speaker-english"
          className={cn(
            heardType,
            "px-0.5 pt-2 text-balance outline-none",
            hasAsked && !onlyWrites && "animate-meaning-in",
          )}
        >
          {[...before.map((one) => one.meaning), meaning].join(" ")}
        </p>
      )}
      {!isSmall && (hasMore || canSlow) && (
        <div className="flex flex-wrap gap-2 pt-3">
          {revealButton}
          {canSlow && (
            <button type="button" onClick={saySlower} className={chipClassName}>
              <TalkIcon name="slower" className="size-5" />
              Slower, please
            </button>
          )}
        </div>
      )}
    </section>
  );
}

const chipClassName =
  "flex min-h-11 items-center justify-center gap-1.75 rounded-[22px] bg-muted px-4 py-1 text-center text-ui-note touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border";

const nothing: readonly SaidBefore[] = [];

const nobody: readonly WordLine[] = [];

function ignore(): void {}
