import { useLayoutEffect, useRef, useState, type RefObject } from "react";

export interface NamesInOneRow {
  readonly row: RefObject<HTMLParagraphElement | null>;
  /** How many names stand there. The row counts the others. */
  readonly shown: number;
}

/**
 * How many of `names` fit in one row with the count of the others, at least one. The children of the row are the names and the
 * count. It measures before the page is painted, and again when the row gets another width or the names change.
 */
export function useNamesInOneRow(names: readonly string[]): NamesInOneRow {
  const row = useRef<HTMLParagraphElement>(null);
  const all = names.join();
  const [width, setWidth] = useState(0);
  const [fit, setFit] = useState({ all, width, shown: names.length });
  if (fit.all !== all || fit.width !== width) setFit({ all, width, shown: names.length });
  const { shown } = fit;

  useLayoutEffect(() => {
    const parts = [...(row.current?.children ?? [])];
    const top = row.current?.getBoundingClientRect().top ?? 0;
    const isOneRow = parts.every((part) => part.getBoundingClientRect().top < top + 8);
    if (!isOneRow && shown > 1) setFit((last) => ({ ...last, shown: shown - 1 }));
  }, [all, width, shown]);

  useLayoutEffect(() => {
    const element = row.current;
    if (element === null) return undefined;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { row, shown };
}
