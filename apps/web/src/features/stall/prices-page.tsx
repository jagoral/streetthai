import type { StallPrice, Voice } from "@streetthai/content";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { ClipError } from "../../components/play-button.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { AnswerWords } from "../answer-drill/answer-words.tsx";
import { otherVoice } from "../conversation/conversation-places.ts";
import { isLowScreen, StallButton, StallFrame, StallHeading } from "./stall-frame.tsx";
import { inBaht, pricesBefore } from "./stall-plan.ts";
import type { StallPageProps } from "./stall-talk.tsx";

/** Before the first talk: the three prices that the seller can say, each with its sound. */
export function PricesPage({ talk, send, voice, audio, motion, isWide, onLeave }: StallPageProps) {
  const goOn = () => send({ type: "went-to-stall" });
  const sellerVoice = otherVoice(voice);
  return (
    <StallFrame
      isWide={isWide}
      onLeave={onLeave}
      keys={{ Enter: goOn }}
      next={
        <StallButton isWide={isWide} onClick={goOn}>
          Go to the stall
        </StallButton>
      }
    >
      <StallHeading
        over="Before you go"
        isPreview={pricesBefore(talk).some(
          ({ card }) => card.lines[sellerVoice].clip?.source === "preview",
        )}
      >
        The seller will say one of these prices.
      </StallHeading>
      <ul className="flex flex-col gap-1.5 pt-3.5 [@media(height<39rem)]:pt-2">
        {pricesBefore(talk).map((price) => (
          <PriceRow
            key={price.baht}
            price={price}
            voice={sellerVoice}
            audio={audio}
            motion={motion}
            isWide={isWide}
          />
        ))}
      </ul>
      <p className="pt-2 text-ui-md text-muted-foreground">Tap each price to hear it.</p>
    </StallFrame>
  );
}

interface PriceRowProps {
  price: StallPrice;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion;
  isWide: boolean;
}

function PriceRow({ price, voice, audio, motion, isWide }: PriceRowProps) {
  const line = price.card.lines[voice];
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const ride = useBallRide({ playback, line, motion });
  return (
    <li className="relative rounded-3xl bg-card px-4.5 pt-2 pb-2.5 @max-[15rem]:px-3 text-card-foreground [@media(height<39rem)]:px-3.5 [@media(height<39rem)]:pt-1 [@media(height<39rem)]:pb-1.5">
      <button
        type="button"
        aria-label={`Play ${inBaht(price)}`}
        aria-pressed={playback.status === "playing"}
        onClick={playback.toggle}
        className="absolute inset-0 z-1 rounded-3xl touch-control"
      />
      <p className="absolute top-2 right-4 text-ui-md text-muted-foreground @max-[15rem]:static">
        {inBaht(price)}
      </p>
      <AnswerWords
        line={line}
        largest={isWide && !isLowScreen() ? 26 : 21}
        ride={ride}
        ring={false}
      />
      <ClipError playback={playback} className="text-left" />
    </li>
  );
}
