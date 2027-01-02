import type { ActingThing } from "@streetthai/talk/acts";
import type { ComponentType, CSSProperties } from "react";
import { CatBody } from "../acts/cat-body.tsx";
import { Mango } from "../acts/mango.tsx";
import { pilePlaces } from "../acts/pile-places.ts";
import { CatFace } from "../words/moving/cat-face.tsx";
import { Tortoise } from "../words/moving/tortoise.tsx";
import styles from "./shelf-act.css?inline";
import { ShelfDrawing, Table, Wall, type ShelfPose } from "./shelf-drawing.tsx";
import type { ShelfWord } from "./shelf-word.ts";
import { Thing } from "./things.tsx";

export interface ShelfActProps {
  word: ShelfWord;
  /** What the line is about. Missing: any thing does, so it is a mango. */
  thing: ActingThing | undefined;
  pose: ShelfPose;
}

/**
 * Acts one small word, as wide and as high as the box around it. This is all that the shelf knows of its cast: a new
 * `turn` mounts it again, and a movement begins only with the pose "acts".
 */
export function ShelfAct({ word, thing, pose }: ShelfActProps) {
  const Sign = signs[word];
  return (
    <>
      <style href="shelf-act" precedence="acts">
        {styles}
      </style>
      <ShelfDrawing pose={pose}>
        <Sign thing={thing} />
      </ShelfDrawing>
    </>
  );
}

type SignProps = Pick<ShelfActProps, "thing">;

/** Something is offered. The cat shakes its head and sends it back. */
function Not({ thing }: SignProps) {
  return (
    <g data-sign="not">
      <Wall ink="leaf" />
      <Table from={18} to={380} top={80} legs={60} />
      <g className="not-cat">
        <g transform="scale(1.12)">
          <Cat />
        </g>
      </g>
      <g className="not-thing">
        <Thing name={thing} />
      </g>
      <g className="not-cat">
        <g transform="scale(1.12)">
          <RightArm />
        </g>
      </g>
    </g>
  );
}

/** There is a pile already. One more, and the table has enough. */
function TooMuch({ thing }: SignProps) {
  return (
    <g data-sign="too-much">
      <Wall ink="lilac" floor={92} />
      <g className="much-table">
        <Table from={74} to={262} top={62} legs={38} />
      </g>
      <g transform="translate(40 99)">
        <Cat />
        <RightArm />
      </g>
      {pilePlaces.slice(0, pileSize).map(([x, y], place) => (
        <g key={`${x} ${y}`} className={place === pileSize - 1 ? "much-last" : undefined}>
          <g data-slot="pile-thing" className="much-thing" style={wayOff(x, y, place)}>
            <Thing name={thing} />
          </g>
        </g>
      ))}
    </g>
  );
}

const pileSize = 15;

interface WayOff extends CSSProperties {
  "--lies": string;
  "--fallen": string;
}

function wayOff(x: number, y: number, place: number): WayOff {
  const [left, turned] = [168 + x, ((place * 47) % 50) - 25];
  const [to, floor] = [left + 50 + ((place * 29) % 50), 88 + (place % 3) * 7];
  return {
    "--lies": `translate(${left}px, ${62 - y}px) rotate(${turned}deg) scale(0.5)`,
    "--fallen": `translate(${to}px, ${floor}px) rotate(${turned + 190 + place * 9}deg) scale(0.5)`,
    animationDelay: `${900 + (pileSize - 1 - place) * 16}ms`,
  };
}

/** The cat looks at an egg, shakes its head, and looks once more. */
function NotYet() {
  return (
    <g data-sign="not-yet">
      <Wall ink="blue" floor={80} />
      <g transform="translate(100 92) scale(1.15)">
        <Cat />
        <RightArm />
      </g>
      <g transform="translate(182 94) scale(1.15)">
        <Egg />
      </g>
    </g>
  );
}

/** The cat looks away for a moment, and the egg has hatched. */
function Already() {
  return (
    <g data-sign="already">
      <Wall ink="blue" floor={80} />
      <g transform="translate(100 92) scale(1.15)">
        <Cat />
        <RightArm />
      </g>
      <g className="already-young">
        <g transform="scale(.52)">
          <Tortoise />
        </g>
      </g>
      <g transform="translate(182 94) scale(1.15)">
        <path
          d="M-20 -23L-12 -17L-5 -25L3 -17L11 -25L20 -19C20 -8 14 0 0 0S-21 -10 -20 -23Z"
          fill="#fdf0d8"
        />
        <path d="M11 -25L20 -19C20 -8 14 0 0 0C8 -5 12 -14 11 -25Z" fill="#ecd9b4" />
      </g>
      <g className="already-cap">
        <g transform="scale(1.15)">
          <path
            d="M-20 0L-12 6L-5 -2L3 6L11 -2L20 4C19 -14 8 -25 0 -25S-19 -14 -20 0Z"
            fill="#fdf0d8"
          />
          <path d="M7 -23C15 -18 19 -8 20 4L11 -2C13 -9 12 -17 7 -23Z" fill="#ecd9b4" />
        </g>
      </g>
      <g className="already-whole">
        <g transform="translate(182 94) scale(1.15)">
          <Egg />
        </g>
      </g>
    </g>
  );
}

/** The tortoise empties its plate and goes into its shell. */
function AlreadyEaten() {
  return (
    <g data-sign="already-eaten">
      <Wall ink="rose" floor={80} />
      <Table from={150} to={262} top={70} legs={26} />
      <g className="eaten-meal">
        {meal.map(([x, y]) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y}) scale(.5)`}>
            <Mango hasLeaf />
          </g>
        ))}
      </g>
      <path d="M178 65H234L226 70H186Z" fill="#ffffff" />
      <g transform="translate(96 94) scale(1.25)">
        <Tortoise />
      </g>
    </g>
  );
}

const meal = [
  [-16, 0],
  [0, 0],
  [16, 0],
  [-8, -12],
  [8, -12],
] as const;

function Egg() {
  return (
    <>
      <path
        d="M0 0C-15 0 -21 -11 -20 -23C-19 -37 -8 -48 0 -48S19 -37 20 -23C21 -11 15 0 0 0Z"
        fill="#fdf0d8"
      />
      <path d="M7 -46C15 -41 19 -32 20 -23C21 -11 15 0 0 0C10 -6 14 -28 7 -46Z" fill="#ecd9b4" />
    </>
  );
}

function Cat() {
  return (
    <>
      <CatBody />
      <path d="M-10 -30V-16" className="shelf-arm" />
      <g className="sign-head">
        <g transform="translate(0 -46) scale(.86)">
          <CatFace />
        </g>
      </g>
    </>
  );
}

function RightArm() {
  return <path d="M10 -30V-15" className="shelf-arm sign-arm" />;
}

const signs: Readonly<Record<ShelfWord, ComponentType<SignProps>>> = {
  not: Not,
  "too-much": TooMuch,
  "not-yet": NotYet,
  already: Already,
  "already-eaten": AlreadyEaten,
};
