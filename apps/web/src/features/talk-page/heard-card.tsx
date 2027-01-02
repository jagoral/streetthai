import type { Told, ToldOwnWord, ToldVoice } from "@streetthai/talk";
import { useEffect, useEffectEvent, useState } from "react";
import { useActAfterVoice } from "../acts/use-act-after-voice.ts";
import { SpeakerCard } from "../daily-talk/speaker-card.tsx";
import { lineType } from "../daily-talk/talk-classes.ts";
import { useAfter } from "../daily-talk/use-after.ts";
import type { LineEnd } from "../daily-talk/use-line-voice.ts";
import { asToFamily } from "./family-line.ts";
import { shownSpeaker } from "./scenes.ts";
import { lineOf, useTalkNow } from "./talk-now.ts";
import { startingLarge } from "../daily-talk/talk-text.ts";
import { quotedBefore, voicesOf } from "./turn-words.ts";

export interface HeardCardProps {
  /** The number of the moment, because "AI voice" stands on the first card of a visit only. */
  at: number;
  told: readonly Told[];
  /** The Learner speaks now, or has spoken. */
  isHushed?: boolean;
  /** Lines to choose from stand under it on a low phone. */
  isSmall?: boolean;
  /** Somebody comes back to it, so nobody speaks by themselves. */
  isSilentAtFirst?: boolean;
  onHeard?: (end: LineEnd) => void;
}

/** Whether somebody is heard on this screen, or says a word that nobody recorded. */
export function hasCard(told: readonly Told[]): boolean {
  return told.some(({ is }) => is !== "sentence");
}

/** What somebody says on this screen. What they say right before it stands on the same card. */
export function HeardCard({
  at,
  told,
  isHushed = false,
  isSmall = false,
  isSilentAtFirst = false,
  onHeard,
}: HeardCardProps) {
  const {
    talk,
    voice,
    isVoiceHeard,
    story,
    shot,
    isGeckoComing,
    onHush,
    firstCardAt,
    answeringTo,
    onHeard: tellPage,
  } = useTalkNow();
  const [waits, setWaits] = useState(isGeckoComing);
  useAfter(voice.clock, waits ? stepsBeforeVoice : undefined, () => setWaits(false));
  const hush = useEffectEvent(onHush);
  useEffect(() => {
    if (isHushed) hush();
  }, [isHushed]);
  const voices = voicesOf(told);
  const last = voices.at(-1);
  const ownWord = told.find((one) => one.is === "own-word");
  const after = useActAfterVoice({
    answering: last && answeringTo(last.clip.line),
    voice,
    isHushed,
    isVoiceHeard,
  });
  if (last === undefined) {
    return ownWord === undefined ? null : <SilentCard said={ownWord} />;
  }
  const lineSaid = ({ clip, means, isToFamily }: ToldVoice) => {
    const whole = lineOf(talk, clip, means);
    return isToFamily ? { ...whole, line: asToFamily(whole.line) } : whole;
  };
  const speaker = shownSpeaker(last.who, story);
  const slowerPlease = talk.lines.find("core-slower-please", talk.voice);
  return (
    <SpeakerCard
      {...lineSaid(last)}
      speaker={{ ...speaker, ...(shot.direction.speaker && { name: shot.direction.speaker }) }}
      others={quotedBefore(told).map((clip) => lineOf(talk, clip).line)}
      before={voices.slice(0, -1).map(lineSaid)}
      voice={after.voice}
      isInEnglish={voices.every(({ showsMeaning }) => showsMeaning)}
      isFirstOfVisit={at === firstCardAt}
      isHushed={isHushed}
      isSmall={isSmall}
      pointsTo={shot.pointsTo}
      isSilentAtFirst={isSilentAtFirst}
      isWaiting={waits}
      slowerPlease={slowerPlease?.spoken}
      onHeard={(end) => {
        tellPage(end);
        after.onOver();
        onHeard?.(end);
      }}
    />
  );
}

const stepsBeforeVoice = 600;

interface SilentCardProps {
  said: ToldOwnWord;
}

function SilentCard({ said: { who, words } }: SilentCardProps) {
  const { story } = useTalkNow();
  const { name, role } = shownSpeaker(who, story);
  return (
    <section
      tabIndex={-1}
      aria-label={name}
      data-slot="speaker-card"
      className="mx-3 rounded-[26px] bg-card p-4 text-card-foreground outline-none"
    >
      <p className="flex flex-wrap gap-x-2 text-ui-note">
        <span className="font-medium">{name}</span>
        <span className="text-muted-foreground">{role}</span>
      </p>
      <p className={lineType}>{startingLarge(words)}.</p>
    </section>
  );
}
