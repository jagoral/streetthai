import { createContext, use, useReducer, type Dispatch, type ReactNode } from "react";

/** What plays beside the shelf. */
export interface ShelfPlay {
  /** The line that played last. Missing: the cat sleeps. */
  readonly line: string | undefined;
  /** Whether its voice has come to its end, so that its picture may act. */
  readonly isHeard: boolean;
  /** Counts what played, because the same line begins from its start again. */
  readonly turn: number;
}

export type ShelfEvent =
  /** Somebody plays the line. What the one before did is over. */
  | { readonly type: "play"; readonly line: string }
  /** The voice of the line came to its end. */
  | { readonly type: "heard"; readonly line: string }
  /** The line was stopped, or did not sound. */
  | { readonly type: "stop"; readonly line: string }
  /** Something plays that the shelf has nothing to do with. */
  | { readonly type: "rest" };

export const shelfAtRest: ShelfPlay = { line: undefined, isHeard: false, turn: 0 };

export function afterShelfEvent(play: ShelfPlay, event: ShelfEvent): ShelfPlay {
  if (event.type === "play") return { line: event.line, isHeard: false, turn: play.turn + 1 };
  if (play.line === undefined) return play;
  if (event.type === "rest") return { ...shelfAtRest, turn: play.turn };
  if (event.line !== play.line || play.isHeard) return play;
  return event.type === "heard" ? { ...play, isHeard: true } : { ...shelfAtRest, turn: play.turn };
}

export interface ShelfPlaysProps {
  children: ReactNode;
}

/** Joins the lines of a page with the shelf on it: each line tells what it plays, and the shelf shows it. */
export function ShelfPlays({ children }: ShelfPlaysProps) {
  const [play, tell] = useReducer(afterShelfEvent, shelfAtRest);
  return (
    <TellShelf value={tell}>
      <Played value={play}>{children}</Played>
    </TellShelf>
  );
}

/** Tells the shelf of the page what a line does. On a page without a shelf nobody listens. */
export function useTellShelf(): Dispatch<ShelfEvent> {
  return use(TellShelf);
}

export function useShelfPlay(): ShelfPlay {
  return use(Played);
}

const TellShelf = createContext<Dispatch<ShelfEvent>>(() => {});
const Played = createContext(shelfAtRest);
