import { useEffect, useState } from "react";
import type { MovingPictures, SetPictures } from "./moving-pictures.ts";

/** The pictures of a Word Set once they are here. Without them the words work as they always do. */
export function useSetPictures(source: MovingPictures, setId: string): SetPictures | undefined {
  const [loaded, setLoaded] = useState<LoadedPictures>();
  useEffect(() => {
    let isCurrent = true;
    source.load(setId).then(
      (pictures) => {
        if (isCurrent) setLoaded({ setId, pictures });
      },
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [setId, source]);
  return loaded?.setId === setId ? loaded.pictures : undefined;
}

interface LoadedPictures {
  readonly setId: string;
  readonly pictures: SetPictures | undefined;
}
