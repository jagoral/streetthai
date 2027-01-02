import type { ActingThing } from "@streetthai/talk/acts";
import type { ComponentType } from "react";
import { CatArms, CatBehind, CatHead } from "../acts/cat/cat-drawing.tsx";
import { Mango } from "../acts/mango.tsx";
import { useStage } from "../acts/stage.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { Tortoise } from "../words/moving/tortoise.tsx";
import { MissesEgg, WaitsForEgg } from "./egg.ts";
import { SendsBack } from "./sends-back.ts";
import styles from "./shelf-act.css?inline";
import { ShelfDrawing, Table, Wall, type ShelfPose } from "./shelf-drawing.tsx";
import { ShelfStage } from "./shelf-stage.ts";
import type { ShelfWord } from "./shelf-word.ts";
import { Thing } from "./things.tsx";
import { thingsOfPile, TooMuch } from "./too-much.ts";

export interface ShelfActProps {
  word: ShelfWord;
  /** What the line is about. Missing: any thing does, so it is a mango. */
  thing: ActingThing | undefined;
  pose: ShelfPose;
  motion: RideMotion;
}

/** Acts one small word, as wide and as high as the box around it. To act it once more, mount it again. */
export function ShelfAct({ word, ...props }: ShelfActProps) {
  const Act = acts[word];
  return (
    <>
      <style href="shelf-act" precedence="acts">
        {styles}
      </style>
      <Act {...props} />
    </>
  );
}

type ActProps = Omit<ShelfActProps, "word">;

/** Something is offered. The cat shakes its head and sends it back. */
function Not({ thing, pose, motion }: ActProps) {
  const drawing = useStage(createNot, pose, motion);
  return (
    <ShelfDrawing ref={drawing}>
      <Wall ink="leaf" />
      <Table from={18} to={282} top={80} legs={60} />
      <g transform="translate(104 80) scale(1.12)">
        <CatBehind />
        <g data-stands="thing">
          <Thing name={thing} isPushed />
        </g>
        <CatHead />
        <CatArms />
      </g>
    </ShelfDrawing>
  );
}

const createNot = () => new ShelfStage((cat) => new SendsBack(cat));

function Much({ thing, pose, motion }: ActProps) {
  const drawing = useStage(createMuch, pose, motion);
  return (
    <ShelfDrawing ref={drawing}>
      <Wall ink="lilac" floor={92} />
      <path data-stands="leg" d="M0 0H7L2 -33H-5Z" className="shelf-legs" />
      <path d="M102 68L98 100H105L110 68Z" className="shelf-legs" />
      <rect data-stands="top" width="130" height="8" rx="3" className="shelf-top" />
      <g transform="translate(40 99)">
        <WholeCat />
      </g>
      {thingsOfPile.map((number) => (
        <g key={number} data-stands={`pile-${number}`}>
          <Thing name={thing} />
        </g>
      ))}
    </ShelfDrawing>
  );
}

const createMuch = () => new ShelfStage(() => new TooMuch());

function NotYet({ pose, motion }: ActProps) {
  const drawing = useStage(createNotYet, pose, motion);
  return (
    <ShelfDrawing ref={drawing}>
      <Wall ink="blue" floor={80} />
      <g transform="translate(100 92) scale(1.15)">
        <WholeCat />
      </g>
      <g transform="translate(182 94) scale(1.15)">
        <Egg />
      </g>
    </ShelfDrawing>
  );
}

const createNotYet = () => new ShelfStage(() => new WaitsForEgg());

function Already({ pose, motion }: ActProps) {
  const drawing = useStage(createAlready, pose, motion);
  return (
    <ShelfDrawing ref={drawing}>
      <Wall ink="blue" floor={80} />
      <g transform="translate(100 92) scale(1.15)">
        <WholeCat />
      </g>
      <g data-stands="young">
        <g transform="scale(-.56 .56)">
          <Tortoise />
        </g>
      </g>
      <g data-stands="half">
        <g transform="scale(1.15)">
          <path
            d="M-20 -23L-12 -17L-5 -25L3 -17L11 -25L20 -19C20 -8 14 0 0 0S-21 -10 -20 -23Z"
            fill="#fdf0d8"
          />
          <path d="M11 -25L20 -19C20 -8 14 0 0 0C8 -5 12 -14 11 -25Z" fill="#ecd9b4" />
        </g>
      </g>
      <g data-stands="cap">
        <g transform="scale(1.15) translate(0 10)">
          <path
            d="M-20 0L-12 6L-5 -2L3 6L11 -2L20 4C19 -14 8 -25 0 -25S-19 -14 -20 0Z"
            fill="#fdf0d8"
          />
          <path d="M7 -23C15 -18 19 -8 20 4L11 -2C13 -9 12 -17 7 -23Z" fill="#ecd9b4" />
        </g>
      </g>
      <g data-stands="whole">
        <g transform="scale(1.15)">
          <Egg />
        </g>
      </g>
    </ShelfDrawing>
  );
}

const createAlready = () => new ShelfStage(() => new MissesEgg());

/** The tortoise empties its plate and goes into its shell. No cat is in it, so styles move it. */
function AlreadyEaten({ pose }: ActProps) {
  return (
    <ShelfDrawing>
      <g data-eats={pose}>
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
    </ShelfDrawing>
  );
}

const meal = [
  [-16, 7],
  [0, 7],
  [16, 7],
  [-8, -5],
  [8, -5],
] as const;

function WholeCat() {
  return (
    <>
      <CatBehind />
      <CatHead />
      <CatArms />
    </>
  );
}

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

const acts: Readonly<Record<ShelfWord, ComponentType<ActProps>>> = {
  not: Not,
  "too-much": Much,
  "not-yet": NotYet,
  already: Already,
  "already-eaten": AlreadyEaten,
};
