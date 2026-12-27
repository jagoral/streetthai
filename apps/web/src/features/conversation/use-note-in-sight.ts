import { useEffect, useRef } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { noteId } from "./conversation-copy.ts";
import type { ConversationRun } from "./conversation-run.ts";

/**
 * On a phone too low for the whole page, scrolls the note clear of the player once a line at the stall was
 * heard, because it then says something new. The next line starts at the top again.
 */
export function useNoteInSight(run: ConversationRun, motion: RideMotion): void {
  const { place } = run;
  const isAtStall = place.part === "stall";
  const isHeard = isAtStall && run.isHeard && run.saying === undefined;
  const shown = useRef(place);
  useEffect(() => {
    if (!isAtStall || shown.current === place) return;
    shown.current = place;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [isAtStall, place]);
  useEffect(() => {
    if (!isHeard) return;
    const note = document.getElementById(noteId)?.getBoundingClientRect();
    const player = document.querySelector('[data-slot="conversation-player"]');
    if (note === undefined || player === null) return;
    const covered = note.bottom + roomUnderNote - player.getBoundingClientRect().top;
    if (covered > 0)
      window.scrollBy({ top: covered, behavior: motion.reduced() ? "instant" : "smooth" });
  }, [isHeard, motion, place]);
}

/** In px. The page fades out over the player in the last 20 of them. */
const roomUnderNote = 24;
