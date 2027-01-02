import { phraseGate } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { PlacePart } from "../three-places/place-parts.tsx";
import { buildUpLink } from "../topics/topic-words.ts";
import { LinkRow } from "./link-row.tsx";
import { practicesOf } from "./practices.ts";
import { RowPicture } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

export const practiseName = "Listen and practise";

export interface PractiseContentProps {
  place: PhrasesPlace;
}

/** Everything to practise by ear and word by word, outside the talks. */
export function PractiseContent({ place: { listAccess } }: PractiseContentProps) {
  const { content } = useRouteContext({ from: "__root__" });
  const buildUps = content.topics.flatMap(({ scenes }) =>
    scenes.flatMap((scene) => scene.buildUps),
  );
  const isLocked = (buildUp: (typeof buildUps)[number]) =>
    phraseGate(buildUp, listAccess) === "locked";
  return (
    <>
      <p className="pt-1 pb-3 text-ui-lead text-balance text-muted-foreground">
        Nobody waits for you here, and nothing is counted.
      </p>
      <ul>
        {practicesOf(content).map(({ id, way, picture, title, detail }) => (
          <LinkRow
            key={id}
            name={id}
            from={practiseName}
            way={way}
            picture={<RowPicture topic={picture} />}
            title={title}
            detail={detail}
          />
        ))}
      </ul>
      {buildUps.length > 0 && (
        <PlacePart title="Build a sentence, word by word" className="pt-7">
          <ul className="snug:grid snug:grid-cols-2 snug:gap-x-12">
            {buildUps
              .toSorted((one, other) => Number(isLocked(one)) - Number(isLocked(other)))
              .map((buildUp) => (
                <LinkRow
                  key={buildUp.id}
                  name={`build/${buildUp.id}`}
                  from={practiseName}
                  way={buildUpLink(buildUp, isLocked(buildUp))}
                  title={`“${buildUp.meaning}”`}
                  isLocked={isLocked(buildUp)}
                />
              ))}
          </ul>
        </PlacePart>
      )}
    </>
  );
}
