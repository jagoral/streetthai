import type { PicturedWord } from "@streetthai/content/word-pictures";
import { useEffect, useState, type ComponentType } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { PictureState } from "../words/moving/use-picture-step.ts";
import { loadWordPicture } from "../words/moving/word-pictures.ts";

export interface LinePictureOptions {
  /** The word of the line that has a picture, if it has one. */
  word: PicturedWord | undefined;
  motion: RideMotion;
  /** The syllable of the line that the voice says now. */
  syllable: number | undefined;
}

export interface LinePicture {
  /** `loading` keeps its place free, and nothing waits for it. `none`: there is none, or it did not load. */
  readonly status: "loading" | "there" | "none";
  readonly drawing: DrawnPicture | undefined;
  readonly state: PictureState;
  /** The line is said from its start. */
  readonly begin: () => void;
  /** Its word is said, or the voice is over without it. It moves now, unless it has moved already. */
  readonly reach: () => void;
  /** The word that starts at this syllable is said alone. Only the word of the picture moves it. */
  readonly tap: (syllable: number) => void;
}

export interface DrawnPicture {
  readonly id: string;
  readonly Drawing: ComponentType;
  readonly styles: string;
}

/**
 * The Moving Picture of one word of a line. It stands until the voice says its word, moves once with it, and again with
 * each tap on the word. With less motion it shows from the start what it would have done.
 */
export function useLinePicture({ word, motion, syllable }: LinePictureOptions): LinePicture {
  const id = word?.picture;
  const [drawing, setDrawing] = useState<DrawnPicture>();
  const [hasFailed, setHasFailed] = useState(false);
  const [step, setStep] = useState<PictureState["step"]>(motion.reduced() ? 1 : 0);

  useEffect(() => {
    if (id === undefined) return;
    let isWanted = true;
    const show = (loaded: DrawnPicture | undefined) => {
      if (!isWanted) return;
      setDrawing(loaded);
      setHasFailed(loaded === undefined);
    };
    loadWordPicture(id).then(
      (set) => {
        const Drawing = set?.drawings[id];
        show(set && Drawing && { id, Drawing, styles: set.styles });
      },
      () => show(undefined),
    );
    return () => {
      isWanted = false;
    };
  }, [id]);

  const isSaid = (at: number) => word !== undefined && at >= word.from && at < word.to;
  const isNow = syllable !== undefined && isSaid(syllable);
  const [wasNow, setWasNow] = useState(isNow);
  if (isNow !== wasNow) {
    setWasNow(isNow);
    if (isNow) setStep(1);
  }

  return {
    status: id === undefined || hasFailed ? "none" : drawing === undefined ? "loading" : "there",
    drawing,
    state: { step, next: step === 0 ? 1 : undefined },
    begin: () => setStep(motion.reduced() ? 1 : 0),
    reach: () => setStep((now) => (now === 0 ? 1 : now)),
    tap: (at) => isSaid(at) && setStep((now) => (now === 1 ? 2 : 1)),
  };
}
