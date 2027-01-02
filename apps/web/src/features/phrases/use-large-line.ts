import type { PhraseCard, PhraseLine, VendorLine } from "@streetthai/content";
import { useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useRepliesAhead } from "../../audio/use-clips-ahead.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { slowerRate } from "../../components/slower-toggle.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import type { PhraseVoices } from "./phrase-voices.tsx";

export interface LargeLineOptions {
  card: PhraseCard;
  voices: PhraseVoices;
  audio: AudioPlayer;
  slower: SlowerStore;
  motion: RideMotion | undefined;
  /** Whether the card opens with the first reply large, as the address of its replies asks. */
  opensWithReply: boolean;
  /** Whether the learner's own line plays as the card opens. */
  playsAtOnce?: boolean;
  /** The phrase that Next phrase leads to, whose clips load last. */
  next?: PhraseCard | undefined;
  /** Whether the screen itself plays the learner's own line, as a page of steps does. */
  playsRepliesOnly?: boolean;
}

/** The line of a Phrase Card that is large, and its sound. */
export interface LargeLine {
  /** The place of the large Reply Variant, or `undefined` for the learner's own line. */
  readonly reply: number | undefined;
  readonly line: PhraseLine | VendorLine;
  readonly playback: ClipPlayback;
  readonly ride: BallRide;
  /**
   * Makes a line large and plays it. Chosen again it stops, or plays once more. A second tap that comes at
   * once with the first one, `at` ms of the same clock, does nothing.
   */
  readonly choose: (reply: number | undefined, at: number) => void;
  /** Makes the learner's own line large again, in silence. */
  readonly close: () => void;
}

/**
 * Every card starts in silence with the learner's own line, also one that was open before. What the address
 * asks for counts when the card opens, because the address changes before the next page is there.
 */
export function useLargeLine({
  card,
  voices,
  audio,
  slower,
  motion,
  opensWithReply,
  playsAtOnce = false,
  next: following,
  playsRepliesOnly = false,
}: LargeLineOptions): LargeLine {
  const isSlower = useSlower(slower);
  const lastTap = useRef(Number.NEGATIVE_INFINITY);
  const opened: Chosen = {
    cardId: card.id,
    reply: opensWithReply && card.replyVariants.length > 0 ? 0 : undefined,
    url: undefined,
  };
  const [last, setChosen] = useState(
    playsAtOnce ? { ...opened, url: card.lines[voices.voice].clip?.url } : opened,
  );
  const chosen = last.cardId === card.id ? last : opened;
  if (chosen !== last) setChosen(opened);
  const { reply } = chosen;
  const lineAt = (at: number | undefined) =>
    (at === undefined ? undefined : card.replyVariants[at]?.lines[voices.replyVoice]) ??
    card.lines[voices.voice];
  const line = lineAt(reply);
  const url = playsRepliesOnly && reply === undefined ? undefined : line.clip?.url;
  if (chosen.url !== undefined && chosen.url !== url) {
    setChosen({ ...chosen, url: undefined });
  }
  const playback = useClipPlayback({
    audio,
    url,
    autoPlay: url !== undefined && chosen.url === url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  useRepliesAhead(audio, card, voices, following);
  const ride = useBallRide({ playback, line, motion, carry: audio });

  return {
    reply,
    line,
    playback,
    ride,
    choose(next, at) {
      const isOther = next !== reply;
      if (!isOther && at - lastTap.current < doubleTap) return;
      lastTap.current = at;
      if (isOther) setChosen({ cardId: card.id, reply: next, url: lineAt(next).clip?.url });
      else playback.toggle();
    },
    close: () => setChosen({ cardId: card.id, reply: undefined, url: undefined }),
  };
}

interface Chosen {
  readonly cardId: string;
  readonly reply: number | undefined;
  /** The clip that the tap started. Another voice for the same line does not start by itself. */
  readonly url: string | undefined;
}

/** In ms. */
const doubleTap = 350;
