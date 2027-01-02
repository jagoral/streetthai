import type { PhrasePlace } from "@streetthai/content/phrase-places";
import { Link, useRouteContext } from "@tanstack/react-router";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { DishPicture } from "../food/dish-picture.tsx";
import { NotEverything } from "../food/not-everything.tsx";
import type { StoredLine } from "../lines/row-line.ts";
import { LinesMark, hiddenForLines } from "../lines/lines-mark.tsx";
import { PlacePart, placeLinkClassName } from "../three-places/place-parts.tsx";
import { countSetWords } from "../words/set-words.ts";
import { LineList } from "./line-list.tsx";
import { LinkRow } from "./link-row.tsx";
import { PassPart } from "./pass-part.tsx";
import { yourLines } from "./phrases-words.ts";
import { linesOfPlace } from "./place-lines.ts";
import { practicesOf } from "./practices.ts";
import { RowPicture, RowSetPicture } from "./row-pictures.tsx";
import type { PhrasesPlace } from "./use-phrases-place.ts";

/** A dish as the strip on "Eat and drink" shows it. */
export interface StripDish {
  readonly slug: string;
  readonly name: string;
}

export interface PlaceContentProps {
  shown: PhrasePlace;
  place: PhrasesPlace;
  /** The free lines of the place, which the page brought with it. */
  brought: readonly StoredLine[];
  /** The dishes on top of "Eat and drink". */
  dishes: readonly StripDish[];
}

/**
 * Everything in one place, in this order: what belongs on top, the own lines of the Learner, the other free ones in
 * their groups, the words and the practice, and last what the Thailand Pass opens.
 */
export function PlaceContent({ shown, place, brought, dishes }: PlaceContentProps) {
  const { yours, groups } = linesOfPlace(shown, place.lines, place.library);
  const own = yours.length > 0 && (
    <LinePart
      key="own"
      title={yourLines}
      ids={yours}
      shown={shown}
      place={place}
      brought={brought}
    />
  );
  const others = groups.map(({ title, phrases }) => (
    <LinePart
      key={title}
      title={title}
      ids={phrases}
      shown={shown}
      place={place}
      brought={brought}
    />
  ));
  return (
    <>
      {dishes.length > 0 && <Dishes dishes={dishes} from={shown.title} />}
      <div data-settled={place.isSettled} className={hiddenForLines}>
        <LinesMark />
        <div className="snug:grid snug:grid-cols-2 snug:gap-x-12">
          {shown.isUrgent === true ? [...others, own] : [own, ...others]}
        </div>
        <WordsAndPractice shown={shown} />
        <PassPart shown={shown} place={place} />
      </div>
    </>
  );
}

interface LinePartProps extends Pick<PlaceContentProps, "shown" | "place" | "brought"> {
  title: string;
  ids: readonly string[];
}

function LinePart({ title, ids, shown, place, brought }: LinePartProps) {
  return (
    <PlacePart title={title}>
      <LineList ids={ids} place={place} from={shown.title} brought={brought} />
    </PlacePart>
  );
}

interface DishesProps extends Pick<PlaceContentProps, "dishes"> {
  from: string;
}

/** The dishes stand with the sentence on allergies, which belongs to every list of them. */
function Dishes({ dishes, from }: DishesProps) {
  const { content, focusReturn } = useRouteContext({ from: "__root__" });
  const all = useOpener(focusReturn, "all-dishes");
  const here = useHere(from);
  return (
    <PlacePart
      title="Order a dish"
      aside={
        <Link to="/food" state={here} {...all} className={placeLinkClassName}>
          All {content.dishCount} dishes
        </Link>
      }
      className="pt-1.5"
    >
      <ul
        data-slot="dish-strip"
        className="-mx-6 flex snap-x scroll-px-6 gap-3.5 overflow-x-auto overscroll-x-contain px-6 pt-1 pb-0.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
      >
        {dishes.map((dish) => (
          <StripDishLink key={dish.slug} dish={dish} from={from} />
        ))}
      </ul>
      <NotEverything className="pt-2.5" />
    </PlacePart>
  );
}

interface StripDishLinkProps {
  dish: StripDish;
  from: string;
}

function StripDishLink({ dish: { slug, name }, from }: StripDishLinkProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  return (
    <li className="w-23 shrink-0 snap-start lg:max-snug:nth-[n+6]:hidden">
      <Link
        to="/food/$slug"
        params={{ slug }}
        state={useHere(from)}
        {...useOpener(focusReturn, openerIn("dishes", slug))}
        className="flex flex-col items-center gap-1.5 rounded-2xl pb-1 text-center text-ui-sm font-medium touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
      >
        <DishPicture slug={slug} className="size-23 max-[374px]:size-23" />
        {name}
      </Link>
    </li>
  );
}

function WordsAndPractice({ shown }: Pick<PlaceContentProps, "shown">) {
  const { content } = useRouteContext({ from: "__root__" });
  const practices = practicesOf(content).filter(({ places }) => places.includes(shown.id));
  const sets = shown.wordSets.flatMap(
    (id) => content.wordSets.find((set) => set.id === id && set.access === "free") ?? [],
  );
  if (practices.length === 0 && sets.length === 0) return null;
  return (
    <PlacePart title="Words and practice">
      <ul>
        {practices.map(({ id, way, picture, title, detail }) => (
          <LinkRow
            key={id}
            name={id}
            from={shown.title}
            way={way}
            picture={<RowPicture topic={picture} />}
            title={title}
            detail={detail}
          />
        ))}
        {sets.map((set) => (
          <LinkRow
            key={set.id}
            name={`set/${set.id}`}
            from={shown.title}
            way={{ to: "/phrases/words/$id", params: { id: set.id } }}
            picture={<RowSetPicture setId={set.id} />}
            title={set.title}
            detail={countSetWords(set)}
          />
        ))}
      </ul>
    </PlacePart>
  );
}
