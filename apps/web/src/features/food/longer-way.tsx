import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { longerNames, whyTheNameDiffers } from "./dish-words.ts";
import { OrderWords } from "./order-words.tsx";
import type { LongerOrder } from "./use-dish-order.ts";

export interface LongerWayButtonProps {
  readonly isOpen: boolean;
  /** Whether it can be seen and pressed. Without it only its place stays, so that nothing moves. */
  readonly isThere: boolean;
  readonly onPress: () => void;
  readonly className?: string;
}

/** Opens and closes the `LongerWay`. It is there only while the order has the meat of the full line. */
export function LongerWayButton({ isOpen, isThere, onPress, className }: LongerWayButtonProps) {
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onMouseDown={keepFocus}
      onClick={onPress}
      className={cn(
        "text-ui-md text-muted-foreground underline underline-offset-4 hover:text-foreground",
        !isThere && "invisible",
        className,
      )}
    >
      A longer way to say it
    </button>
  );
}

export interface LongerWayProps {
  readonly slug: string;
  readonly longer: LongerOrder;
  readonly audio: AudioPlayer;
  readonly playbackRate: number;
  /** Hears that it is about to sound, so that the order is silent. */
  readonly onSound: () => void;
  readonly isOneRow: boolean;
  readonly className?: string;
}

/** The full line of a dish under a name of its own, because it always asks for the usual plate. */
export function LongerWay({
  slug,
  longer: { line, amount, usual },
  audio,
  playbackRate,
  onSound,
  isOneRow,
  className,
}: LongerWayProps) {
  const url = line.clip?.url;
  const playback = useClipPlayback({ audio, url, playbackRate });
  const name = [longerNames[slug] ?? usual, amount].filter(Boolean).join(", ");
  const nameDiffers = whyTheNameDiffers[slug];
  return (
    <div role="group" aria-label={name} className={className}>
      <div className="flex items-center gap-3 pb-2 lg:pb-1 lg:[&_button]:size-11">
        {url !== undefined && (
          <PlayButton
            playback={{
              ...playback,
              toggle: () => {
                onSound();
                playback.toggle();
              },
            }}
            label={`Play: ${name}`}
            size="small"
          />
        )}
        <p className="text-ui-md font-medium text-pretty">{name}</p>
      </div>
      <ClipError playback={playback} className="pb-2 text-left" />
      <OrderWords
        sentence={line}
        isOneRow={isOneRow}
        largest={26}
        onPart={(part) => {
          onSound();
          if (url !== undefined) audio.playPart(url, part);
        }}
      />
      {nameDiffers !== undefined && (
        <p className="text-ui-sm text-pretty lg:max-snug:hidden">{nameDiffers}</p>
      )}
    </div>
  );
}
