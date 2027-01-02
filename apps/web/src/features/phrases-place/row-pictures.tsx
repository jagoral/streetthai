import type { PhrasePlaceId } from "@streetthai/content/phrase-places";
import type { ReactNode } from "react";
import { NavGlyph } from "../../components/nav-items.tsx";
import { cn } from "../../lib/utils.ts";
import { DishPicture } from "../food/dish-picture.tsx";
import { vowelHelp } from "../sounds/vowel-help.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { SetPicture } from "../words/set-picture.tsx";

export interface PlacePictureProps {
  id: PhrasePlaceId;
}

/** The picture of a place, which is only for the eye. */
export function PlacePicture({ id }: PlacePictureProps) {
  const picture = pictures[id];
  return picture === undefined ? (
    <DishPicture slug="pad-thai" className={cn(size, "max-[374px]:size-11")} />
  ) : (
    <RowPicture topic={picture} />
  );
}

export interface RowPictureProps {
  topic: string;
}

/** The picture of a Topic or of a practice in a row. */
export function RowPicture({ topic }: RowPictureProps) {
  return <TopicPicture topic={topic} drawing="small" className={shape} />;
}

export interface RowSetPictureProps {
  setId: string;
}

/** The picture of a Word Set in a row. */
export function RowSetPicture({ setId }: RowSetPictureProps) {
  return <SetPicture setId={setId} className={shape} />;
}

export interface RowSignProps {
  children: ReactNode;
}

/** The sign of a row that has no picture. */
export function RowSign({ children }: RowSignProps) {
  return (
    <span aria-hidden="true" className={cn(shape, "flex items-center justify-center bg-secondary")}>
      {children}
    </span>
  );
}

export function ListenSign() {
  return (
    <RowSign>
      <NavGlyph strokeWidth={2} className="size-5.5">
        <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
        <rect x="3" y="13.5" width="4.5" height="6.5" rx="2" />
        <rect x="16.5" y="13.5" width="4.5" height="6.5" rx="2" />
      </NavGlyph>
    </RowSign>
  );
}

/** The four vowel letters that English does not have. */
export function LettersSign() {
  return (
    <RowSign>
      <span className="grid w-7 grid-cols-2 text-center font-sound text-[0.8125rem]/3.75 font-semibold">
        {Object.keys(vowelHelp).map((letter) => (
          <span key={letter}>{letter}</span>
        ))}
      </span>
    </RowSign>
  );
}

const pictures: Readonly<Record<PhrasePlaceId, string | undefined>> = {
  eat: undefined,
  around: "getting-around",
  help: "health",
  buy: "shopping",
  first: "greetings",
  people: "introducing-yourself",
  room: "hotel",
  out: "sea",
  words: "words",
};

const size = "size-11";
const shape = "size-11 shrink-0 rounded-xl";
