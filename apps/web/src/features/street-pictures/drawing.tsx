import { useEffect, useState, useSyncExternalStore } from "react";
import { cn } from "../../lib/utils.ts";

export interface DrawingProps {
  /** The address of a file that tools/street-art/export.ts wrote. */
  file: string;
  /** Files of the same size that lie over it, from the lowest to the top one. */
  over?: readonly string[];
  size: DrawingSize;
  slot: string;
  className: string;
  isMovable: boolean;
  /** Shows the colours of the dark theme on a light page, too. */
  isEvening?: boolean;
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
  over = [],
  size: { width, height },
  slot,
  className,
  isMovable,
  isEvening = false,
}: DrawingProps) {
  return (
    <svg
      aria-hidden="true"
      data-slot={slot}
      data-street-light={isEvening ? "evening" : undefined}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("shrink-0", className)}
    >
      <Shapes file={file} isMovable={isMovable} />
      {over.map((upper) => (
        <Shapes key={upper} file={upper} isMovable={isMovable} />
      ))}
    </svg>
  );
}

function Shapes({ file, isMovable }: Pick<DrawingProps, "file" | "isMovable">) {
  const parts = useParts(isMovable ? file : undefined);
  return parts === undefined ? (
    <use href={`${file}#picture`} />
  ) : (
    <g dangerouslySetInnerHTML={{ __html: parts }} />
  );
}

function useParts(file: string | undefined): string | undefined {
  const [first] = useState(file);
  const readyAtOnce = useSyncExternalStore(
    never,
    () => ready.get(first ?? ""),
    () => undefined,
  );
  const [last, setLast] = useState<LoadedParts>();
  useEffect(() => {
    if (file === undefined) return;
    let isWanted = true;
    loadParts(file).then(
      (parts) => isWanted && setLast({ parts }),
      () => isWanted && setLast({ parts: undefined }),
    );
    return () => {
      isWanted = false;
    };
  }, [file]);
  if (file === undefined) return undefined;
  return last === undefined ? readyAtOnce : last.parts;
}

interface LoadedParts {
  /** Missing when the drawing did not come. */
  readonly parts: string | undefined;
}

/** The parts of a movable drawing. Once they are loaded, it has them from its first moment. */
export async function loadParts(file: string): Promise<string | undefined> {
  const response = await fetch(file);
  const parts = partsIn(await response.text());
  if (parts !== undefined) ready.set(file, parts);
  return parts;
}

/** What the server sends has its drawing from the file, also in the first render of the browser. */
const never = () => () => undefined;

const ready = new Map<string, string>();

/** What a file draws, for an element that has the size of the file. */
export function partsIn(text: string): string | undefined {
  const [, symbol] = symbolInFile.exec(text) ?? [];
  return symbol === undefined ? undefined : `<svg ${symbol}</svg>`;
}

const symbolInFile = /<symbol id="picture" (.*)<\/symbol>/s;
