import type { WordPicture } from "@streetthai/content/word-pictures";
import { pictureBeside, whoActsIn } from "@streetthai/talk/acts";
import { useCallback } from "react";
import { useLate } from "../../lib/use-late.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { MovingPicture } from "../words/moving/moving-picture.tsx";
import type { PictureState } from "../words/moving/use-picture-step.ts";
import { loadWordPicture } from "../words/moving/word-pictures.ts";
import styles from "./shelf-scene.css?inline";
import { ShelfAct } from "./shelf-act.tsx";
import type { ShelfPose } from "./shelf-drawing.tsx";
import type { ShelfPlay } from "./shelf-play.tsx";
import { shelfWordOf } from "./shelf-word.ts";
import { SleepingCat } from "./sleeping-cat.tsx";

export interface ShelfSceneProps {
  play: ShelfPlay;
  motion?: RideMotion;
}

/**
 * What belongs to the line that plays: its small word, or else its Moving Picture, or else the cat that sleeps on. It
 * stands while the voice speaks and acts once after it. With less motion it stands from the start as it would end.
 */
export function ShelfScene({
  play: { line, isHeard, turn },
  motion = browserMotion,
}: ShelfSceneProps) {
  if (line === undefined) return <SleepingCat />;
  const pose = motion.reduced() ? "still" : isHeard ? "acts" : "waits";
  const who = whoActsIn(line);
  const word = shelfWordOf(who);
  if (word !== undefined) {
    return (
      <div key={turn} data-slot="shelf-act" data-act={word} data-pose={pose} className="size-full">
        <ShelfAct word={word} thing={who?.with} pose={pose} />
      </div>
    );
  }
  const picture = pictureBeside(line);
  if (picture === undefined) return <SleepingCat />;
  return <PictureOnShelf key={picture} picture={picture} turn={turn} pose={pose} />;
}

interface PictureOnShelfProps {
  picture: WordPicture;
  turn: number;
  pose: ShelfPose;
}

function PictureOnShelf({ picture, turn, pose }: PictureOnShelfProps) {
  const load = useCallback(() => loadWordPicture(picture), [picture]);
  const loaded = useLate(load, true);
  const drawing = loaded?.drawings[picture];
  if (loaded === undefined || drawing === undefined) return <SleepingCat />;
  return (
    <div
      key={turn}
      data-picture={picture}
      data-slot="shelf-picture"
      data-pose={pose}
      className="size-full"
    >
      <style href="shelf-scene" precedence="acts">
        {styles}
      </style>
      <style href={`shelf-${picture}`} precedence="moving">
        {loaded.styles}
      </style>
      <MovingPicture drawing={drawing} timing={atOnce} state={states[pose]} />
    </div>
  );
}

/** The movement begins at once, because a clip ends with a quarter of a second without a voice. */
const atOnce = { starts: [0], ends: [0.45], length: 0.45 };

const states: Readonly<Record<ShelfPose, PictureState>> = {
  waits: { step: 0, next: 1 },
  acts: { step: 1, next: undefined },
  still: { step: 1, next: undefined },
};
