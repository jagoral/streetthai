import { useEffect, useState } from "react";
import { cn } from "../../lib/utils.ts";

export interface DrawingProps {
  /** The address of a file that tools/street-art/export.ts wrote. */
  file: string;
  size: DrawingSize;
  slot: string;
  className: string;
  isMovable: boolean;
}

export interface DrawingSize {
  readonly width: number;
  readonly height: number;
}

/**
 * A drawing of the street, which is only for the eye: the words beside it say what it shows. Its file has the
 * colours of both themes, and the page chooses. A movable one is shown from its file first, and then its parts
 * come into the page. When `file` changes, the old drawing stays until the parts of the next one are there.
 */
export function Drawing({
  file,
  size: { width, height },
  slot,
  className,
  isMovable,
}: DrawingProps) {
  const parts = useParts(isMovable ? file : undefined);
  return (
    <svg
      aria-hidden="true"
      data-slot={slot}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("shrink-0", className)}
    >
      {parts === undefined ? (
        <use href={`${file}#picture`} />
      ) : (
        <g dangerouslySetInnerHTML={{ __html: parts }} />
      )}
    </svg>
  );
}

function useParts(file: string | undefined): string | undefined {
  const [lastLoaded, setLastLoaded] = useState<string>();
  useEffect(() => {
    if (file === undefined) return;
    let isWanted = true;
    loadParts(file).then(
      (loaded) => isWanted && setLastLoaded(loaded),
      () => isWanted && setLastLoaded(undefined),
    );
    return () => {
      isWanted = false;
    };
  }, [file]);
  return file === undefined ? undefined : lastLoaded;
}

async function loadParts(file: string): Promise<string | undefined> {
  const response = await fetch(file);
  const [, symbol] = symbolInFile.exec(await response.text()) ?? [];
  return symbol === undefined ? undefined : `<svg ${symbol}</svg>`;
}

const symbolInFile = /<symbol id="picture" (.*)<\/symbol>/s;
