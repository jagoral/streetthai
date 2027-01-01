import type { WordLine } from "@streetthai/content";
import { useEffect, useMemo, useRef } from "react";
import type { ClipReading } from "../../audio/audio-player.ts";
import type { TalkClock } from "./talk-clock.ts";

export interface VoiceWaveProps {
  line: WordLine;
  isPlaying: boolean;
  clipTime: () => ClipReading | undefined;
  clock: TalkClock;
}

/**
 * The sound of a line that somebody else said, as bars that fill while it plays. It shows where the voice speaks and
 * pauses and nothing of its tones, so it gives nothing away.
 */
export function VoiceWave({ line, isPlaying, clipTime, clock }: VoiceWaveProps) {
  const { bars, width } = useMemo(() => waveOf(line), [line]);
  const filled = useRef<SVGPathElement>(null);

  useEffect(() => {
    const path = filled.current;
    if (!isPlaying || path === null) return;
    let cancel: (() => void) | undefined;
    const show = (share: number) => {
      path.style.clipPath = `inset(-1px ${(1 - share) * 100}% -1px 0)`;
    };
    const follow = () => {
      const time = clipTime();
      show(time === undefined ? 0 : Math.min(1, time.position / time.length));
      cancel = clock.nextFrame(follow);
    };
    show(0);
    cancel = clock.nextFrame(follow);
    return () => {
      cancel?.();
      path.style.clipPath = "";
    };
  }, [clipTime, clock, isPlaying]);

  return (
    <svg
      aria-hidden="true"
      data-slot="voice-wave"
      viewBox={`0 0 ${width} ${waveHeight}`}
      width={width}
      height={waveHeight}
      className="mt-1.5 h-6.5 max-w-full"
      preserveAspectRatio="xMinYMid meet"
      strokeWidth={3}
      strokeLinecap="round"
    >
      <path d={bars} className="stroke-input" />
      <path ref={filled} d={bars} className="talk-wave-filled stroke-foreground" />
    </svg>
  );
}

interface Wave {
  readonly bars: string;
  readonly width: number;
}

const waveHeight = 26;
const barStep = 5;
const mostWidth = 176;

function waveOf({ syllables, clip }: WordLine): Wave {
  const length = clip?.timing?.length ?? syllables.length * 0.35;
  const count = Math.round(Math.min(mostWidth, length * 46 + 50) / barStep);
  const starts = clip?.timing?.starts ?? syllables.map((_, at) => (at * length) / syllables.length);
  const ends = clip?.timing?.ends ?? [...starts.slice(1), length];
  const bars = Array.from({ length: count }, (_, bar) => {
    const moment = ((bar + 0.5) / count) * length;
    const syllable = starts.findLastIndex((start) => start <= moment);
    const [start = 0, end = length] = [starts[syllable], ends[syllable]];
    const isSaid = syllable >= 0 && moment <= end;
    const swell = isSaid ? Math.sin(Math.PI * ((moment - start) / (end - start))) : 0;
    const height = Math.max(0.5, swell * (0.55 + 0.45 * unevenness(bar)) * (waveHeight - 4));
    const top = (waveHeight - height) / 2;
    return `M${bar * barStep + 2.5} ${top.toFixed(1)}v${height.toFixed(1)}`;
  });
  return { bars: bars.join(""), width: count * barStep };
}

/** A number from 0 to 1 that looks like chance and is always the same for a bar. */
function unevenness(bar: number): number {
  return ((bar * 7 + 3) % 11) / 10;
}
