import type { PhraseCard, TopicSummary, Voice, WordSetSummary } from "@streetthai/content";
import { Link, linkOptions } from "@tanstack/react-router";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { useHasFailed, useHeard } from "../../audio/use-heard.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { learnName } from "../../components/learn-name.ts";
import { SaidAfterSound } from "../../components/said-after-sound.tsx";
import { saidLine } from "./stage-cards.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { asTitle } from "../../lib/as-title.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { useWayBack } from "../../lib/came-from.tsx";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import {
  listSearch,
  originSearch,
  type SetBehind,
  type SimpleBehind,
  foundInList,
  wayToFound,
} from "../saved/list-search.ts";
import { SaveButton, SaveMessage } from "../saved/save-button.tsx";
import type { SavedHere } from "../saved/use-saved.tsx";
import { TrailBar } from "../steps/trail-bar.tsx";
import { CardBody } from "./card-body.tsx";
import { noMeanings, type MeaningsSetting } from "./meanings-setting.ts";
import type { NotedPhrase } from "./good-to-know.tsx";
import { OnwardKey } from "./onward-key.tsx";
import { PhraseMoreSheet } from "./phrase-more-sheet.tsx";
import { PhrasePlayer } from "./phrase-player.tsx";
import { PhraseSwipe, type PhraseNeighbours, type PhraseSwipeHand } from "./phrase-swipe.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";
import { sceneTrail, type ScenePlace } from "./scene-place.ts";
import { useLargeLine } from "./use-large-line.ts";

export interface PhraseCardScreenProps {
  card: NotedPhrase;
  audio: AudioPlayer;
  /** Shared by every card, so Slower stays on when the learner opens another one. */
  slower: SlowerStore;
  voices: PhraseVoices;
  memory: StageMemory;
  /** Whether the meaning of each word stands under the large line, and its switch in More. */
  meanings?: MeaningsSetting | undefined;
  motion?: RideMotion | undefined;
  /** The phrases that a swipe opens. */
  neighbours?: PhraseNeighbours;
  /** The id of the phrase that comes next, also while its card is not loaded. Without it the list ends here. */
  nextId?: string | undefined;
  /** The card of `nextId`, once it is loaded, where it is not the one that a swipe opens. */
  following?: PhraseCard | undefined;
  /** Where the phrase stands in its list, which a screen reader hears when another one opens. */
  place?: PhrasePlace | undefined;
  /** Where the phrase stands in its Scene. Without it the page says nothing of a Scene. */
  scenePlace?: ScenePlace | undefined;
  /** Whether the phrase is done, so that its stroke in the line of its Scene has its colour. */
  isDone?: boolean;
  /** What a screen reader hears of the Scene when another phrase opens. */
  sceneText?: string | undefined;
  onOpen?: (card: PhraseCard) => void;
  /** What Save shows and does, and the list to go back to. Without it there is no Save. */
  saved?: SavedHere | undefined;
  /** The Topic of the phrase, where Back leads unless the phrase was opened from Saved. */
  topic: Pick<TopicSummary, "id" | "title">;
  /** Whether Learn opened the phrase. Back and Done then lead there. */
  isFromLearn?: boolean;
  /** The Word Set that opened the phrase, where Back leads then. */
  set?: (SetBehind & Pick<WordSetSummary, "title">) | undefined;
  /** The simple phrase that opened its Fuller Version, where Back and Done lead then. */
  simple?: SimpleBehind | undefined;
  /** Whether the first reply is large when the card opens, as its own address asks. */
  opensWithReply?: boolean;
  /** What stands under the title of a card while the learner's own line is large, such as a `LineRowParts`. */
  also?: ((card: PhraseCard) => ReactNode) | undefined;
  /** What stands at the foot of a card, such as the name of the Scene that ends with it. `isReply`: a reply is large. */
  foot?: ((card: PhraseCard, isReply: boolean) => ReactNode) | undefined;
  /** What stands at the end of the line over the title of a card. */
  aside?: ((card: PhraseCard) => ReactNode) | undefined;
  /** What the Learner can say to a reply of a card, such as an `AnswerRow`. */
  answerTo?: ((card: PhraseCard, reply: string) => ReactNode) | undefined;
  /** Hears a tap on the arrow back to the list. */
  onBack?: () => void;
  /** Hears that the learner has met the phrase: they heard their own line, or went on with Next or Done, unless its clip failed. */
  onMeet?: (() => void) | undefined;
  /** Hears a tap on Done, which leads to the list too. */
  onDone?: () => void;
  /**
   * Whether the day ends here, so that Next is Finish and leads to Learn. A swipe still opens the next phrase.
   */
  endsDay?: boolean;
}

export interface PhrasePlace {
  readonly at: number;
  readonly of: number;
}

/**
 * The core ch.07 §1C Phrase Card, a pushed screen at least one screen tall: one large line, the learner's own
 * or a reply, and a player that stays at the bottom, with no Thai script (ADR-0006). Play is the ball that
 * rides the strokes with the voice. Slower slows both, also mid-phrase, and stays on in every card until
 * tapped again. The key right of Play goes on to the next phrase in silence, and is Done after the last one,
 * which leads to the list. A swipe across the phrase does the same, and also goes back, whichever line is
 * large. Another phrase takes the place of this one while the player stays, so the focus stays on its key and a
 * quick second tap counts. Save stands beside More and always keeps the phrase. It does nothing while a swipe
 * takes the phrase away. Everything else is in the More sheet.
 */
export function PhraseCardScreen({
  card,
  audio,
  slower,
  voices,
  memory,
  meanings,
  motion,
  neighbours = noNeighbours,
  nextId,
  following = neighbours.next,
  place,
  scenePlace,
  isDone = false,
  sceneText,
  onOpen = () => {},
  saved,
  topic,
  isFromLearn = false,
  set,
  simple,
  opensWithReply = false,
  also,
  foot,
  aside,
  answerTo,
  onBack,
  onMeet,
  onDone,
  endsDay = false,
}: PhraseCardScreenProps) {
  const leavingId = useRef<string | undefined>(undefined);
  const swipe = useRef<PhraseSwipeHand>(null);
  useLayoutEffect(() => {
    leavingId.current = undefined;
  }, [card.id]);
  const [firstId] = useState(card.id);
  const [hasMoved, setHasMoved] = useState(false);
  if (!hasMoved && card.id !== firstId) setHasMoved(true);
  const [leftId, setLeftId] = useState<string | undefined>(undefined);
  if (leftId !== undefined && leftId !== card.id) setLeftId(undefined);
  const showsMeanings = useDeviceSwitch(meanings ?? noMeanings);
  const list = saved?.list;
  const { reply, line, playback, ride, choose } = useLargeLine({
    card,
    voices,
    audio,
    slower,
    motion,
    opensWithReply,
    next: following,
  });
  const large = reply === undefined ? undefined : card.replyVariants[reply];
  const ownPlayback = useClipPlayback({
    audio,
    url: large === undefined ? undefined : card.lines[voices.voice].clip?.url,
  });
  const heard = large === undefined ? playback : ownPlayback;
  useHeard(heard, onMeet);
  const hasFailed = useHasFailed(heard, card.lines[voices.voice].clip?.url);
  const leave = () => {
    if (!hasFailed) onMeet?.();
  };
  const back = useWayBack(isFromLearn ? toLearn : wayBack({ list, topic, set, simple }));
  const isEnd = nextId === undefined && !endsDay;
  const slides = !endsDay && nextId !== undefined && nextId === neighbours.next?.id;
  const onward = (
    <OnwardKey
      isEnd={isEnd}
      isFinish={endsDay}
      way={
        endsDay
          ? { to: "/" }
          : nextId === undefined
            ? { ...back.link, resetScroll: false }
            : { to: "/phrases/$id", params: { id: nextId }, search: listSearch(list), state: true }
      }
      onGo={slides ? () => swipe.current?.goOn() : undefined}
      onDone={() => {
        leave();
        if (isEnd) onDone?.();
      }}
    />
  );
  return (
    <ScreenFrame
      slot="phrase-card"
      headerClassName="px-3"
      header={
        <>
          <Link
            {...back.link}
            resetScroll={false}
            onClick={(event) => {
              if (isPlainClick(event)) onBack?.();
            }}
            aria-label={`Back to ${back.name}`}
            className={iconButtonClassName}
          >
            <Chevron direction="back" className="size-5.5" />
          </Link>
          {scenePlace !== undefined && saved?.save.message === undefined && (
            <div className="@container flex min-w-0 flex-1 justify-center">
              <SceneTrail
                key={scenePlace.scene.id}
                {...scenePlace}
                voice={voices.voice}
                isDone={isDone}
              />
            </div>
          )}
          <div key={card.id} className="flex min-w-0 items-center">
            {saved !== undefined && (
              <>
                <SaveMessage save={saved.save} className="mr-0.5 min-w-0 text-right text-ui-sm" />
                <SaveButton
                  isAway={large !== undefined}
                  save={{
                    ...saved.save,
                    toggle: () => {
                      if (leavingId.current !== card.id) saved.save.toggle();
                    },
                  }}
                />
              </>
            )}
            <PhraseMoreSheet
              card={card}
              audio={audio}
              memory={memory}
              meanings={meanings}
              playback={large === undefined ? playback : ownPlayback}
              {...(card.replyVariants.length > 0 && {
                reply: { voice: voices.replyVoice, onVoiceChange: voices.onReplyVoiceChange },
                explained: {
                  line,
                  who: large === undefined ? "You say" : "They may say",
                  meaning: asTitle((large ?? card).meaning),
                },
              })}
              voice={voices.voice}
              onVoiceChange={voices.onVoiceChange}
            />
          </div>
        </>
      }
      footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
      footer={
        line.clip === undefined ? (
          <div className="@container mx-auto flex max-w-[390px] justify-end px-6">{onward}</div>
        ) : (
          <PhrasePlayer
            audio={audio}
            playback={playback}
            label={large === undefined ? "Play your line" : "Play their line"}
            ride={ride}
            slower={slower}
            onward={onward}
          />
        )
      }
    >
      <PhraseSwipe
        id={card.id}
        hand={swipe}
        neighbours={neighbours}
        list={list}
        onOpen={(other) => {
          if (other.id === neighbours.next?.id) leave();
          onOpen(other);
        }}
        onLeave={() => {
          leavingId.current = card.id;
          setLeftId(card.id);
          playback.stop();
          ride.endNow();
        }}
        drawn={(other) => (
          <CardBody
            card={other}
            voices={voices}
            showsMeanings={showsMeanings}
            also={also?.(other)}
            foot={foot?.(other, false)}
            aside={aside?.(other)}
          />
        )}
      >
        <CardBody
          card={card}
          voices={voices}
          showsMeanings={showsMeanings}
          reply={reply}
          isSaved={saved?.save.isSaved}
          isPlaying={playback.status === "playing"}
          ride={ride}
          onChoose={choose}
          also={also?.(card)}
          foot={foot?.(card, reply !== undefined)}
          aside={aside?.(card)}
          answer={large && answerTo?.(card, large.meaning)}
        />
      </PhraseSwipe>
      <SaidAfterSound
        text={
          large && leftId === undefined
            ? saidLine({ who: "They may say", meaning: large.meaning })
            : undefined
        }
        hasSound={line.clip !== undefined}
        isSounding={playback.status === "playing"}
      />
      <p aria-live="polite" className="sr-only">
        {hasMoved && place !== undefined && (
          <span>{`Phrase ${place.at} of ${place.of}: ${asTitle(card.meaning)}`}</span>
        )}
        {hasMoved && sceneText !== undefined && (
          <>
            {/[.!?]$/.test(asTitle(card.meaning)) ? " " : ". "}
            <span>{sceneText}</span>
          </>
        )}
      </p>
    </ScreenFrame>
  );
}

interface SceneTrailProps extends Pick<ScenePlace, "scene" | "at"> {
  voice: Voice;
  isDone: boolean;
}

/**
 * The phrases of the open Scene as one line of strokes. The open one gets its colour, and the ball goes to its
 * end, once it is done, as on Home. So the line is full once the last phrase was heard.
 */
function SceneTrail({ scene, at, voice, isDone }: SceneTrailProps) {
  const steps = useMemo(
    () => scene.phrases.map(({ meaning, tones }) => ({ name: meaning, tone: tones[voice] })),
    [scene, voice],
  );
  return (
    <TrailBar
      label={`${scene.title}, phrase ${at + 1} of ${steps.length}`}
      steps={steps}
      size={sceneTrail}
      step={at}
      isHeard={isDone}
      className="relative hidden shrink-0 @min-[150px]:block"
    />
  );
}

type BackProps = Pick<PhraseCardScreenProps, "topic" | "set" | "simple"> & Pick<SavedHere, "list">;

const toLearn = { name: learnName, link: linkOptions({ to: "/" }) };

/** Where Back and Done lead, and its name, unless Learn opened the phrase. */
function wayBack({ list, topic, set, simple }: BackProps) {
  if (simple !== undefined) {
    const { id, meaning, search } = simple;
    return {
      name: asTitle(meaning),
      link: linkOptions({ to: "/phrases/$id", params: { id }, search }),
    };
  }
  if (list === "saved") return { name: "Saved", link: linkOptions({ to: "/saved" }) };
  const found = foundInList(list);
  if (found !== undefined) {
    const { name, link } = wayToFound(found);
    return { name, link: linkOptions({ to: link.to }) };
  }
  if (set === undefined) {
    return {
      name: topic.title,
      link: linkOptions({ to: "/topics/$id", params: { id: topic.id } }),
    };
  }
  return {
    name: set.title,
    link: linkOptions({
      to: "/phrases/words/$id",
      params: { id: set.id },
      search: originSearch(set.from),
    }),
  };
}

const noNeighbours: PhraseNeighbours = { previous: undefined, next: undefined };
