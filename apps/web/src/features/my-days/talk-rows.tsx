import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Chevron } from "../../components/chevron.tsx";
import type { TalkHeld } from "../days/diary-entry.ts";
import { PlacePart } from "../three-places/place-parts.tsx";
import { where } from "../three-places/where.ts";
import { DayPicture } from "./day-picture.tsx";
import { useEntryOpener } from "./diary-row.tsx";

export interface TalksBeforeProps {
  /** The ids of the whole talks that were held on another phone. */
  talks: readonly string[];
  className?: string;
}

/** Whole talks that the account knows and this diary does not. Nobody knows their dates here. */
export function TalksBefore({ talks, className }: TalksBeforeProps) {
  const shown = useShownTalks(talks);
  if (shown === undefined || shown.length === 0) return null;
  return (
    <PlacePart title="Before this phone" {...(className !== undefined && { className })}>
      <ul>
        {shown.map((talk) => (
          <TalkBefore key={talk.talk} talk={talk} />
        ))}
      </ul>
    </PlacePart>
  );
}

type ShownTalk = Pick<TalkHeld, "talk" | "name" | "picture">;

interface TalkBeforeProps {
  talk: ShownTalk;
}

function TalkBefore({ talk: { talk, name, picture } }: TalkBeforeProps) {
  return (
    <li>
      <Link
        to={where.held}
        hash={talk}
        hashScrollIntoView={false}
        {...useEntryOpener({ id: talk })}
        className="flex min-h-19.5 items-center gap-4 rounded-2xl py-1.75 touch-control transition-[scale] duration-120 ease-settle active:scale-98 motion-reduce:active:scale-100"
      >
        <DayPicture name={picture} className="h-16 w-18 rounded-2xl" />
        <span className="min-w-0 flex-1">
          <span className="block text-[1.125rem]/[1.3] font-medium">{name}</span>
          <span className="block text-ui-sm text-muted-foreground">A whole talk</span>
        </span>
        <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}

/** Their names and pictures, or `undefined` while these load. They load only when there is such a talk. */
export function useShownTalks(talks: readonly string[]): readonly ShownTalk[] | undefined {
  const wanted = talks.join(" ");
  const [shown, setShown] = useState<readonly ShownTalk[]>();
  useEffect(() => {
    if (wanted === "") return;
    let isCurrent = true;
    import("./held-talk.ts")
      .then(({ shownTalk }) => wanted.split(" ").flatMap((id) => shownTalk(id) ?? []))
      .then(
        (talked) => isCurrent && setShown(talked),
        () => isCurrent && setShown(none),
      );
    return () => {
      isCurrent = false;
    };
  }, [wanted]);
  return wanted === "" ? none : shown;
}

const none: readonly ShownTalk[] = [];
