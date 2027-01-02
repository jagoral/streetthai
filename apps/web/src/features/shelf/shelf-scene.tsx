import type { ContentCatalog } from "@streetthai/content";
import { hasPictureBeside, pictureBeside, whoActsIn } from "@streetthai/talk/acts";
import { useRouteContext } from "@tanstack/react-router";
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
        <ShelfAct word={word} thing={who?.with} pose={pose} motion={motion} />
      </div>
    );
  }
  if (!hasPictureBeside(line)) return <SleepingCat />;
  return <PictureOnShelf key={line} line={line} turn={turn} pose={pose} />;
}

interface PictureOnShelfProps {
  line: string;
  turn: number;
  pose: ShelfPose;
}

function PictureOnShelf({ line, turn, pose }: PictureOnShelfProps) {
  const { content } = useRouteContext({ from: "__root__" });
  const load = useCallback(() => loadPicture(content, line), [content, line]);
  const loaded = useLate(load, true);
  if (loaded === undefined) return <SleepingCat />;
  const { picture, drawing, styles: moves } = loaded;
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
        {moves}
      </style>
      <MovingPicture drawing={drawing} timing={atOnce} state={states[pose]} />
    </div>
  );
}

/** Reads the words of the line, which its row doesn't carry, and takes the picture of one of them. */
async function loadPicture(content: ContentCatalog, line: string) {
  const spoken =
    (await content.getPhrase(line))?.lines.female ??
    (await content.loadTalkLines([line])).find(line, "female")?.spoken;
  const picture = spoken && pictureBeside(line, spoken)?.picture;
  const file = picture && (await loadWordPicture(picture));
  const drawing = file && file.drawings[picture];
  return file && drawing ? { picture, drawing, styles: file.styles } : undefined;
}

/** The movement begins at once, because a clip ends with a quarter of a second without a voice. */
const atOnce = { starts: [0], ends: [0.45], length: 0.45 };

const states: Readonly<Record<ShelfPose, PictureState>> = {
  waits: { step: 0, next: 1 },
  acts: { step: 1, next: undefined },
  still: { step: 1, next: undefined },
};
