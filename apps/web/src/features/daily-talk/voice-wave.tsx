import type { WordLine } from "@streetthai/content";
import { useEffect, useMemo, useRef } from "react";
import type { ClipReading } from "../../audio/audio-player.ts";
import { eachFrame, type TalkClock } from "./talk-clock.ts";

export interface VoiceWaveProps {
  line: WordLine;
  isPlaying: boolean;
  clipTime: () => ClipReading | undefined;
  clock: TalkClock;
  /** The first syllable of a word that stands out, and the one after its last. */
  marked?: MarkedWord | undefined;
}

interface MarkedWord {
  readonly from: number;
  readonly to: number;
}

/**
 * The sound of a line that somebody else said, as bars that fill while it plays. It shows where the voice speaks and
 * pauses and nothing of its tones, so it gives nothing away.
 */
export function VoiceWave({ line, isPlaying, clipTime, clock, marked }: VoiceWaveProps) {
  const { bars, width } = useMemo(() => waveOf(line), [line]);
  const filled = useRef<SVGPathElement>(null);
  const { starts, ends, length } = line.clip?.timing ?? {};
  const [from, to] = [starts?.[marked?.from ?? -1], ends?.[(marked?.to ?? 0) - 1]];

  useEffect(() => {
    const path = filled.current;
    if (!isPlaying || path === null) return;
    const show = (share: number) => {
      path.style.clipPath = `inset(-1px ${(1 - share) * 100}% -1px 0)`;
    };
    show(0);
    const cancel = eachFrame(clock, () => {
      const time = clipTime();
      show(time === undefined ? 0 : Math.min(1, time.position / time.length));
    });
    return () => {
      cancel();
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
      {from !== undefined && to !== undefined && length !== undefined && (
        <path
          d={bars}
          data-slot="wave-marked"
          className="stroke-foreground"
          style={{
            clipPath: `inset(-1px ${(1 - to / length) * 100}% -1px ${(from / length) * 100}%)`,
          }}
        />
      )}
      <path ref={filled} d={bars} data-slot="wave-filled" className="stroke-foreground" />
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

function unevenness(bar: number): number {
  return ((bar * 7 + 3) % 11) / 10;
}
