import { phrasePlace, phrasePlaces } from "@streetthai/content/phrase-places";
import { Link, useRouteContext } from "@tanstack/react-router";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { StoredLine } from "../lines/row-line.ts";
import { LinesMark, hiddenForLines } from "../lines/lines-mark.tsx";
import { useSavedRows } from "../saved/use-saved.tsx";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { PlacePart, placeLinkClassName } from "../three-places/place-parts.tsx";
import { passNotice } from "../topics/pass-notice.ts";
import { LineChips } from "./line-chips.tsx";
import { LineList } from "./line-list.tsx";
import { LinkRow } from "./link-row.tsx";
import { dayOneLines, fewestLines, phrasesName, yourLines } from "./phrases-words.ts";
import { PlaceRow } from "./place-row.tsx";
import { LettersSign, ListenSign } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";
import { where } from "../three-places/where.ts";

export interface PhrasesHomeProps {
  place: PhrasesPlace;
  /** The lines for somebody who has none of their own. */
  dayOne: readonly StoredLine[];
}

/** What Phrases shows while the Learner looks for nothing: their own lines first, then the places. */
export function PhrasesHome({ place, dayOne }: PhrasesHomeProps) {
  return (
    <>
      <PassNotice place={place} />
      <OwnLines place={place} dayOne={dayOne} />
      <PlacePart title="What do you need?" className="pt-5">
        <ul>
          {phrasePlaces
            .filter(({ id }) => id !== "words")
            .map((shown) => (
              <PlaceRow key={shown.id} shown={shown} place={place} from={phrasesName} />
            ))}
        </ul>
      </PlacePart>
      <MoreRows place={place} />
      <p className="pt-3.5 text-ui-sm text-muted-foreground">Every voice here is an AI voice.</p>
    </>
  );
}

function MoreRows({ place }: Pick<PhrasesHomeProps, "place">) {
  const { content } = useRouteContext({ from: "__root__" });
  return (
    <PlacePart title="More" className="pt-6">
      <ul>
        <PlaceRow shown={phrasePlace("words")} place={place} from={phrasesName} />
        <LinkRow
          name="practise"
          from={phrasesName}
          way={{ to: where.practise }}
          picture={<ListenSign />}
          title="Listen and practise"
          detail="prices, answers, a talk at the drinks stall"
        />
        {content.hasSoundIntro && (
          <LinkRow
            name="sounds"
            from={phrasesName}
            way={{ to: "/sounds" }}
            picture={<LettersSign />}
            title={soundsTitle}
            detail="the tones, the colours, four new letters"
          />
        )}
      </ul>
    </PlacePart>
  );
}

/** The newest lines of the Learner, or three good ones for the first day. */
function OwnLines({ place, dayOne }: PhrasesHomeProps) {
  const { content, saved } = useRouteContext({ from: "__root__" });
  const savedCount = useSavedRows(saved, content.phrases)?.length;
  const { isSettled, lines } = place;
  const isNew = lines.taught.size < fewestLines;
  const newest = [...new Set([...lines.lately, ...lines.learned, ...lines.taught])];
  return (
    <div data-settled={isSettled} className={cn("min-h-69.5", hiddenForLines)}>
      <LinesMark />
      <PlacePart title={isNew ? "Good to have on day one" : yourLines} className="pt-4.5">
        {isNew ? (
          <p className="text-ui-note text-muted-foreground">Play a line, or show it to somebody.</p>
        ) : (
          <LineChips shown="lately" savedCount={savedCount} learnedCount={lines.learned.length} />
        )}
        {isNew && savedCount !== undefined && savedCount > 0 && (
          <LineChips sets={["saved"]} savedCount={savedCount} />
        )}
        <LineList
          ids={isNew ? dayOneLines : newest.slice(0, fewestLines)}
          place={place}
          from={phrasesName}
          brought={dayOne}
        />
        {isNew && (
          <SoundsLink name="sounds-of-day-one" className={placeLinkClassName}>
            {soundsTitle}
          </SoundsLink>
        )}
      </PlacePart>
    </div>
  );
}

/** Why everything with a lock is closed, for somebody who had the Thailand Pass. */
function PassNotice({ place: { listAccess } }: Pick<PhrasesHomeProps, "place">) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const opener = useOpener(focusReturn, "pass-notice");
  const here = useHere(phrasesName);
  const notice = passNotice(listAccess);
  if (notice === null) return null;
  return (
    <div
      data-slot="pass-notice"
      className="mt-3.5 flex gap-3 rounded-3xl bg-card px-4 pt-3.5 pb-1.5 text-card-foreground"
    >
      {notice.isWarning && <WarningIcon className="size-6 shrink-0" />}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-pretty",
            notice.isWarning ? "text-ui-md font-medium" : "text-ui-note",
          )}
        >
          {notice.text}
        </p>
        <Link to={notice.to} state={here} {...opener} className={placeLinkClassName}>
          {notice.action}
        </Link>
      </div>
    </div>
  );
}
