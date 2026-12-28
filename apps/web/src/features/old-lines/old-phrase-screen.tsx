import type { ContentCatalog, TopicPhrase } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { useHeard } from "../../audio/use-heard.ts";
import type { Clock } from "../../billing/clock.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { KeyCaption } from "../../components/key-caption.tsx";
import { learnName } from "../../components/learn-name.ts";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { ignoreHeldKey } from "../../stage/stage-keys.ts";
import { useHighPoliteNote } from "../learner/high-polite-note.ts";
import { CardBody } from "../phrases/card-body.tsx";
import type { MeaningsSetting } from "../phrases/meanings-setting.ts";
import { PhrasePlayer } from "../phrases/phrase-player.tsx";
import type { PhraseVoices } from "../phrases/phrase-voices.tsx";
import { sceneTrail } from "../phrases/scene-place.ts";
import { useLargeLine } from "../phrases/use-large-line.ts";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { SaveButton, SaveMessage } from "../saved/save-button.tsx";
import { SavedProvider, useSavedHere, type Saving } from "../saved/use-saved.tsx";
import { TrailBar } from "../steps/trail-bar.tsx";
import type { TrailSize } from "../steps/trail.ts";
import { earlierTitle, newPhrasesName, skipName } from "./names.ts";
import {
  MissedKey,
  WhatToDo,
  hiddenWordsClassName,
  isLongTrail,
  placeText,
  useTrail,
} from "./old-phrase-parts.tsx";
import type { OldPhrases } from "./use-old-phrases.ts";
import { openerIn } from "../../lib/focus-return.ts";
import { LettersHelp } from "../sounds/letters-help.tsx";

export interface OldPhraseScreenProps {
  old: OldPhrases;
  content: ContentCatalog;
  clock: Clock;
  /** Lets the Learner save the phrase here, as on its page. */
  saving: Saving;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  meanings: MeaningsSetting;
  /** What comes after them, such as “New phrases”, or “Home” at the end of the day. */
  after: string;
  /** Goes there. */
  onEnd: () => void;
  motion?: RideMotion | undefined;
}

/**
 * The phrases from earlier days on a phone, one after another. Each is the page of the phrase with its words
 * hidden: the Learner says it from its meaning, and Play shows whether it was right. The strokes at the top are
 * the phrases of today, so their end is in sight. After the last one Next leads to the new phrases, and the
 * way there is open at any time. Those at the end of the day lead to Home.
 */
export function OldPhraseScreen(props: OldPhraseScreenProps) {
  const { old, content, clock, saving } = props;
  return (
    <>
      <SavedProvider
        {...saving}
        clock={clock}
        items={content.phrases}
        list={undefined}
        phraseId={old.phrases[old.at ?? 0]?.id}
      >
        <OldPhraseOnScreen {...props} />
      </SavedProvider>
      <p aria-live="polite" className="sr-only">
        {placeText(old)}
      </p>
    </>
  );
}

function OldPhraseOnScreen(props: OldPhraseScreenProps) {
  const { old, content, clock } = props;
  const { phrases, at = 0 } = old;
  const cards = usePhraseCards(
    content,
    phrases.map(({ id }) => id),
    clock,
  );
  const goesOn = useRef(false);
  const phrase = phrases[at];
  if (phrase === undefined) return <EmptyScreen />;
  const card = cards.cardOf(phrase.id);
  if (card !== undefined)
    return <OpenPhrase key={phrase.id} {...props} card={card} goesOn={goesOn} />;
  return (
    <ScreenFrame slot="old-phrase" headerClassName="px-3" header={<Header {...props} />}>
      <div className="px-6 pt-10">
        <h1 tabIndex={-1} className="text-ui-xl text-balance outline-none">
          {asTitle(phrase.meaning)}
        </h1>
        {!cards.isWaiting && (
          <button
            type="button"
            onClick={cards.retry}
            className="mt-4 min-h-11 touch-control rounded-full bg-card px-5 text-ui-md font-medium"
          >
            Try again
          </button>
        )}
      </div>
    </ScreenFrame>
  );
}

/** Stands while nobody knows yet which phrases come back. */
export function EmptyScreen() {
  return (
    <ScreenFrame slot="old-phrase">
      <h1 aria-busy="true" className="sr-only">
        {earlierTitle}
      </h1>
    </ScreenFrame>
  );
}

interface OpenPhraseProps extends OldPhraseScreenProps {
  card: TopicPhrase;
  /** Whether Next has just opened another phrase, whose Next then has the focus. */
  goesOn: { current: boolean };
}

function OpenPhrase(props: OpenPhraseProps) {
  const { old, card, audio, slower, voices, meanings, after, onEnd, motion, goesOn } = props;
  const { at = 0 } = old;
  const next = useRef<HTMLButtonElement>(null);
  const [isHeard, setHeard] = useState(false);
  const { playback, ride, line } = useLargeLine({
    card,
    voices,
    audio,
    slower,
    motion,
    opensWithReply: false,
  });
  if (playback.status === "playing" && !isHeard) setHeard(true);
  useHeard(playback, old.hear);
  const whyHigh = useHighPoliteNote(isHeard ? card : undefined);
  const alone = useMemo(() => ({ ...card, replyVariants: [], cue: undefined }), [card]);
  useLayoutEffect(() => {
    if (goesOn.current) next.current?.focus({ preventScroll: true });
    goesOn.current = false;
  }, [goesOn]);
  const onward = (
    <NextKey
      ref={next}
      name={old.isLast ? after : "Next phrase"}
      isReady={old.isLast && isHeard}
      onPress={() => {
        playback.stop();
        ride.endNow();
        if (old.isLast) onEnd();
        else {
          goesOn.current = true;
          old.goOn();
        }
      }}
    />
  );
  return (
    <ScreenFrame
      slot="old-phrase"
      headerClassName="px-3"
      header={<Header {...props} isHeard={isHeard} />}
      footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
      footer={
        line.clip === undefined ? (
          <div className="@container mx-auto flex max-w-[390px] justify-end px-6">{onward}</div>
        ) : (
          <PhrasePlayer
            audio={audio}
            playback={playback}
            label="Play your line"
            ride={ride}
            slower={slower}
            onward={onward}
          />
        )
      }
    >
      <div className={cn("flex flex-1 flex-col", !isHeard && hiddenWordsClassName)}>
        <CardBody
          card={alone}
          voices={voices}
          showsMeanings={useDeviceSwitch(meanings)}
          isPlaying={playback.status === "playing"}
          ride={ride}
          aside={
            <p className="absolute top-3 right-0 text-ui-sm leading-6 text-muted-foreground @max-[260px]:static">
              {`${at + 1} of ${old.phrases.length} from earlier days`}
            </p>
          }
          also={<WhatToDo isHeard={isHeard} note={whyHigh(card)} className="pt-1 text-ui-md" />}
          foot={
            <div className="flex flex-col items-center">
              <MissedKey isHeard={isHeard} comesTomorrow={old.comesTomorrow} onMiss={old.miss} />
              <LettersHelp
                name={openerIn("earlier", "letters")}
                syllables={line.syllables}
                onOpen={old.keep}
                {...(!isHeard && { className: "invisible" })}
              />
            </div>
          }
        />
      </div>
    </ScreenFrame>
  );
}

/** For up to 14 strokes, 164 px in all, between the buttons of a phone that is 360 px wide. */
const longTrail: TrailSize = { stroke: 8, gap: 4, high: 10 };

interface HeaderProps extends Pick<OldPhraseScreenProps, "old" | "voices" | "after" | "onEnd"> {
  isHeard?: boolean;
}

function Header({ old, voices, after, onEnd, isHeard = false }: HeaderProps) {
  const { phrases, at = 0 } = old;
  const steps = useTrail(phrases, voices.voice);
  const { save } = useSavedHere();
  const isLong = isLongTrail(phrases);
  return (
    <>
      <Link to="/" aria-label={`Back to ${learnName}`} className={iconButtonClassName}>
        <Chevron direction="back" className="size-5.5" />
      </Link>
      <div className="@container flex min-w-0 flex-1 justify-center">
        {save.message === undefined && (
          <TrailBar
            label={`${earlierTitle}, ${at + 1} of ${phrases.length}`}
            steps={steps}
            size={isLong ? longTrail : sceneTrail}
            step={at}
            isHeard={isHeard}
            className={cn(
              "relative hidden shrink-0",
              isLong ? "@min-[164px]:block" : "@min-[90px]:block",
            )}
          />
        )}
        {save.message === undefined && isLong && (
          <p className="hidden self-center text-ui-sm whitespace-nowrap text-muted-foreground @min-[64px]:block @min-[164px]:hidden">
            {at + 1} of {phrases.length}
          </p>
        )}
        <SaveMessage save={save} className="min-w-0 self-center text-right text-ui-sm" />
      </div>
      <button
        type="button"
        onClick={onEnd}
        aria-label={after === newPhrasesName ? skipName : undefined}
        className={cn(
          "min-h-11 min-w-11 touch-control rounded-full bg-card px-4 text-center text-ui-md font-medium text-card-foreground transition-colors duration-120 ease-settle active:bg-tab-pill",
          old.isLast && "invisible",
        )}
      >
        {after === newPhrasesName ? "Skip" : after}
      </button>
      <SaveButton save={save} />
    </>
  );
}

interface NextKeyProps {
  ref: RefObject<HTMLButtonElement | null>;
  name: string;
  /** Whether it leads out of the old phrases and the last one was heard, so that it is dark. */
  isReady: boolean;
  onPress: () => void;
}

/** The key right of Play, in the look and the place of the one on the page of a phrase. */
function NextKey({ ref, name, isReady, onPress }: NextKeyProps) {
  return (
    <div className="relative flex w-fit min-w-12 justify-center justify-self-end">
      <button
        ref={ref}
        type="button"
        aria-label={name}
        data-practice=""
        onKeyDown={ignoreHeldKey}
        onClick={onPress}
        className={cn(
          "flex size-11 touch-control items-center justify-center rounded-full transition-[scale,background-color,color] duration-180 ease-settle active:scale-96 motion-reduce:transition-none motion-reduce:active:scale-100 @min-[320px]:size-15 forced-colors:outline-1 forced-colors:outline-solid forced-colors:focus-visible:outline-3",
          isReady ? "bg-primary text-primary-foreground" : "bg-card",
        )}
      >
        <Chevron direction="forward" className="size-5.5" />
      </button>
      <KeyCaption isStrong={isReady}>{name}</KeyCaption>
    </div>
  );
}
