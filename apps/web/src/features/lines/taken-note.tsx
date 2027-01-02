import { useId, useLayoutEffect, useRef, type RefObject } from "react";
import { Tick } from "../../components/tick.tsx";

export interface TakenNoteProps {
  /** What a screen reader calls "Undo". */
  undoName: string;
  /** Without it there is no "Undo". */
  onUndo?: (() => void) | undefined;
  children: string;
}

/**
 * What stands in the place of a button that has brought something into the talks: a tick, the promise and "Undo", which
 * takes the focus and reads the promise to somebody who does not see it.
 */
export function TakenNote({ undoName, onUndo, children }: TakenNoteProps) {
  const noteId = useId();
  return (
    <>
      <p id={noteId} className="flex min-w-0 items-center gap-2.5 text-ui-note font-medium">
        <Tick className="size-5 shrink-0 transition-[opacity,scale] duration-200 ease-settle starting:opacity-0 motion-safe:starting:scale-50" />
        <span>{children}</span>
      </p>
      {onUndo !== undefined && (
        <button
          type="button"
          aria-label={undoName}
          aria-describedby={noteId}
          onClick={onUndo}
          className="ml-auto flex min-h-11 min-w-11 items-center justify-end pl-3 text-ui-note underline decoration-input underline-offset-5 touch-control transition-opacity duration-120 ease-settle active:opacity-60"
        >
          Undo
        </button>
      )}
    </>
  );
}

export interface FocusAfterSwap {
  /** Give it to what holds both buttons. */
  readonly row: RefObject<HTMLDivElement | null>;
  /** A press that puts another button in the place of the pressed one. */
  readonly swapping: (press: () => void) => () => void;
}

/** Hands the focus from a button to the one that takes its place, when `isSwapped` changes after a press. */
export function useFocusAfterSwap(isSwapped: boolean): FocusAfterSwap {
  const row = useRef<HTMLDivElement>(null);
  const wasPressed = useRef(false);
  useLayoutEffect(() => {
    if (!wasPressed.current) return;
    wasPressed.current = false;
    row.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [isSwapped]);
  return {
    row,
    swapping: (press) => () => {
      wasPressed.current = true;
      press();
    },
  };
}
