import type { SpokenLine, Voice } from "@streetthai/content";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SoundStart } from "../../audio/sound-start.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import type { Clock } from "../../billing/clock.ts";
import type { Point } from "../../ride/ball-route.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { createGlide, type Departure } from "./glide.ts";
import type { LandingMotion } from "./landing-motion.ts";

export interface LandingOptions {
  /** The voice of the chosen polite word, or `undefined` before the choice. */
  readonly voice: Voice | undefined;
  readonly lines: Readonly<Record<Voice, SpokenLine>>;
  readonly audio: AudioPlayer;
  readonly clock: Pick<Clock, "sleep">;
  readonly motion: LandingMotion;
  readonly rideMotion?: RideMotion | undefined;
  readonly soundStarts: SoundStart;
  /** Asks for a polite word. The page changes when `voice` does, which may be a moment later. */
  readonly onChoose: (voice: Voice) => void;
}

/** What the landing page shows and does, from the first press to the clip that plays. */
export interface Landing {
  readonly page: RefObject<HTMLElement | null>;
  /** Holds the copies of what fades out. */
  readonly layer: RefObject<HTMLDivElement | null>;
  readonly playButton: RefObject<HTMLButtonElement | null>;
  /** The voice that the page shows. It follows `voice` at once. */
  readonly shown: Voice | undefined;
  /** The card that was pressed, until the page changes. */
  readonly pressed: Voice | undefined;
  /** `at` is where a finger or the mouse pressed. */
  readonly choose: (voice: Voice, at?: Point) => void;
  readonly playback: ClipPlayback;
  /** Whether Play shows Stop: the clip plays, or was asked for and will play. */
  readonly isPlaying: boolean;
  /** Whether the clip plays, or will play by itself. */
  readonly isSounding: boolean;
  readonly togglePlay: () => void;
  readonly ride: BallRide;
  readonly hasRing: boolean;
  /** Start and the links beside it can be seen, and then pressed, some time after the first press. */
  readonly start: StartState;
  /** Whether a press on the switch is the second half of a double tap on a card. */
  readonly isDoubleTap: (at: Point) => boolean;
}

export type StartState = "hidden" | "closed" | "open";

export function useLanding({
  voice,
  lines,
  audio,
  clock,
  motion,
  rideMotion,
  soundStarts,
  onChoose,
}: LandingOptions): Landing {
  const page = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const departure = useRef<LastState | undefined>(undefined);
  const chosenHere = useRef<Voice | undefined>(undefined);
  const firstPress = useRef<Point | undefined>(undefined);
  const isStillNow = useRef(true);
  const isClipToCome = useRef(false);
  const playInTap = useRef<(() => void) | undefined>(undefined);
  const change = useRef(0);
  const cueNow = useRef<Cue>("none");
  const [glide] = useState(() => createGlide(motion));
  const [shown, setShown] = useState(voice);
  const [pressed, setPressed] = useState<Voice | undefined>(undefined);
  const [cue, showCue] = useState<Cue>("none");
  const [isStill, setIsStill] = useState(true);
  const [start, setStart] = useState<StartState>(voice === undefined ? "hidden" : "open");

  const line = shown === undefined ? noLine : lines[shown];
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const { status, clipTime } = playback;
  const latest = useRef(playback);
  const heard = useCallback(() => (isStillNow.current ? clipTime() : undefined), [clipTime]);
  const ride = useBallRide({
    playback: useMemo(() => ({ ...playback, clipTime: heard }), [playback, heard]),
    line,
    motion: rideMotion,
  });

  const setCue = (next: Cue) => {
    cueNow.current = next;
    showCue(next);
  };

  useLayoutEffect(() => {
    latest.current = playback;
  });

  useLayoutEffect(() => {
    if (voice === undefined || voice === shown || page.current === null) return;
    departure.current = { isFirst: shown === undefined, seen: glide.leave(page.current) };
    isStillNow.current = false;
    isClipToCome.current = true;
    setIsStill(false);
    setShown(voice);
  }, [glide, shown, voice]);

  useLayoutEffect(() => {
    const left = departure.current;
    if (left === undefined || shown === undefined) return;
    if (page.current === null || layer.current === null) return;
    departure.current = undefined;
    const { isFirst, seen } = left;
    const isReduced = motion.reduced();
    const times = isFirst ? firstChoice : laterChoice;
    const stillAt = isReduced ? 0 : times.still;
    change.current += 1;
    const mine = change.current;
    const at = (ms: number, act: () => void) =>
      void clock.sleep(ms).then(() => {
        if (change.current === mine) act();
      });

    if (chosenHere.current === shown) setCue("due");
    chosenHere.current = undefined;
    setPressed(undefined);
    if (isFirst) window.scrollTo({ top: 0, behavior: "instant" });
    if (!isReduced) {
      glide.arrive(page.current, seen, {
        layer: layer.current,
        duration: times.still,
        fade: times.fade,
        sideFirst: isFirst ? politeName(shown) : undefined,
      });
      if (isFirst) fadeIn(page.current, motion);
      else drawWord(page.current, politeName(shown), motion);
    }
    const playClip = () => {
      isClipToCome.current = false;
      if (cueNow.current !== "none") latest.current.toggle();
      setCue("none");
    };
    if (isReduced || soundStarts === "in-the-tap") playInTap.current = playClip;
    else at(stillAt, playClip);
    at(stillAt, () => {
      isStillNow.current = true;
      setIsStill(true);
    });
    if (!isFirst) return;
    playButton.current?.focus({ preventScroll: true });
    void clock.sleep(switchOpensAt).then(() => (firstPress.current = undefined));
    void clock.sleep(isReduced ? startSeenAt : 0).then(() => setStart("closed"));
    void clock.sleep(startOpensAt).then(() => setStart("open"));
  }, [clock, glide, motion, shown, soundStarts]);

  useEffect(() => {
    playInTap.current?.();
    playInTap.current = undefined;
  }, [shown]);

  return {
    page,
    layer,
    playButton,
    shown,
    pressed,
    choose(next, at) {
      if (next === shown || next === chosenHere.current) return;
      if (shown === undefined) firstPress.current = at;
      chosenHere.current = next;
      setPressed(next);
      const url = lines[next].clip?.url;
      if (url === undefined) playback.stop();
      else playback.prepare(url);
      onChoose(next);
    },
    playback,
    isPlaying: status === "playing" || cue === "asked",
    isSounding: status === "playing" || cue !== "none",
    togglePlay() {
      if (status === "playing" || !isClipToCome.current) playback.toggle();
      else if (cue === "asked") {
        setCue("none");
        playback.stop();
      } else {
        if (cue === "none") playback.prepare();
        setCue("asked");
      }
    },
    ride,
    hasRing: isStill && !ride.ballIsOut,
    start,
    isDoubleTap({ x, y }) {
      const first = firstPress.current;
      return first !== undefined && Math.hypot(x - first.x, y - first.y) <= doubleTapReach;
    },
  };
}

/** The name under which the polite word glides from its card into the line. */
export function politeName(voice: Voice): string {
  return `polite-${voice}`;
}

/**
 * Whether the clip will play by itself once the words stand still. `asked`: somebody pressed Play before
 * that, and sees Stop.
 */
type Cue = "none" | "due" | "asked";

interface LastState {
  readonly isFirst: boolean;
  readonly seen: Departure;
}

const noLine: SpokenLine = { syllables: [] };

/** In ms, from the moment the page changes. */
const firstChoice = { fade: 90, still: 520 };
const laterChoice = { fade: 80, still: 400 };
const switchOpensAt = 560;
const doubleTapReach = 24;
const startSeenAt = 440;
const startOpensAt = 740;

/** What is new after the first choice, and then the meaning of the polite word. */
function fadeIn(page: HTMLElement, motion: LandingMotion): void {
  const appear = [{ opacity: 0 }, { opacity: 1 }];
  for (const part of page.querySelectorAll<HTMLElement>("[data-enters]")) {
    const isMeaning = part.dataset["enters"] === "late";
    motion.animate(part, appear, {
      delay: isMeaning ? 400 : 260,
      duration: isMeaning ? 120 : 180,
      fill: "backwards",
    });
  }
}

/** The new polite word after a change: its stroke is drawn and its letters appear with it. */
function drawWord(page: HTMLElement, name: string, motion: LandingMotion): void {
  const word = page.querySelector(`[data-glide="${name}"]`);
  const options = { delay: 120, duration: 220, fill: "backwards" } as const;
  if (word !== null) motion.animate(word, [{ opacity: 0 }, { opacity: 1 }], options);
  for (const stroke of word?.querySelectorAll('[data-slot="tone-stroke"]') ?? []) {
    motion.animate(
      stroke,
      [{ clipPath: "inset(-100% 150% -100% -50%)" }, { clipPath: "inset(-100% -50% -100% -50%)" }],
      options,
    );
  }
}
