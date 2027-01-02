import type { ComponentType } from "react";
import { cn } from "../../lib/utils.ts";
import type { ThingAct } from "./acts.ts";
import styles from "./place-thing.css?inline";

export interface PlaceThingProps {
  act: ThingAct;
  /** False once it has come to its end, which is what stands here without any movement. */
  moves: boolean;
  /** On the other side of the picture than the person who speaks. */
  isOnRight: boolean;
}

/**
 * One thing that does what somebody has just said, at their own place. It stands on the upper edge of their card, and
 * on a laptop at the foot of the picture, so it hides neither of them. Put it into a `Place`.
 */
export function PlaceThing({ act, moves, isOnRight }: PlaceThingProps) {
  const Thing = things[act];
  return (
    <>
      <style href="place-thing" precedence="acts">
        {styles}
      </style>
      <svg
        aria-hidden="true"
        data-slot="place-thing"
        data-act={act}
        data-moves={moves}
        viewBox="-45 -80 90 80"
        className={cn(
          "absolute h-28 w-31.5 overflow-visible compact:h-20 compact:w-22.5 lg:h-52 lg:w-58.5",
          act === "rain-falls" ? "bottom-1/2" : "bottom-7.5 compact:bottom-5.5 lg:bottom-6",
          isOnRight && "-scale-x-100",
          act === "rain-falls"
            ? isOnRight
              ? "right-1/4"
              : "left-1/4"
            : isOnRight
              ? "right-5 lg:right-10"
              : "left-5 lg:left-10",
        )}
      >
        <Thing />
      </svg>
    </>
  );
}

const things: Readonly<Record<ThingAct, ComponentType>> = {
  "bag-comes": Bag,
  "chilli-comes": OneChilli,
  "chilli-goes-back": ChilliSentBack,
  "chillies-tip": TooManyChillies,
  "glass-gets-ice": IceInGlass,
  "rain-falls": Rain,
  "umbrella-opens": Umbrella,
};

function OneChilli() {
  return (
    <g className="thing-rises">
      <Plate />
      <g className="thing-falls">
        <g transform="translate(0 -14) rotate(-62) scale(2)">
          <Chilli />
        </g>
      </g>
    </g>
  );
}

function ChilliSentBack() {
  return (
    <g className="thing-rises">
      <g className="thing-goes-back">
        <Plate />
        <g transform="translate(-8 -14) rotate(-68) scale(1.8)">
          <Chilli />
        </g>
        <g transform="translate(9 -15) rotate(-48) scale(1.8)">
          <Chilli />
        </g>
      </g>
    </g>
  );
}

function TooManyChillies() {
  return (
    <g className="thing-rises">
      <path d="M-9 0L0 -16L9 0Z" fill="#a5652f" />
      <g className="thing-tips">
        <rect x="-38" y="-21" width="76" height="6" rx="3" fill="#c9814a" />
        {heap.map(([x, y, turn], index) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(1.5)`}>
            <Chilli isBehind={index % 2 === 1} />
          </g>
        ))}
        <g className="thing-falls">
          <g transform="translate(24 -32) rotate(-74) scale(1.5)">
            <Chilli />
          </g>
        </g>
      </g>
    </g>
  );
}

const heap = [
  [-20, -28, -70],
  [0, -28, -64],
  [18, -28, -76],
  [-9, -40, -58],
  [10, -40, -80],
] as const;

function IceInGlass() {
  return (
    <g className="thing-rises">
      <path d="M-20 -52H20L15 -2Q15 0 13 0H-13Q-15 0 -15 -2Z" fill="#eef3fa" opacity=".82" />
      <path
        d="M-17.500 -38H17.500L14 -4Q13.800 -2.500 12 -2.500H-12Q-13.800 -2.500 -14 -4Z"
        fill="#8fc6ea"
      />
      <g className="thing-falls">
        <rect
          x="-13"
          y="-45"
          width="14"
          height="14"
          rx="3"
          transform="rotate(-9 -6 -38)"
          fill="#ffffff"
        />
      </g>
      <g className="thing-falls thing-falls-next">
        <rect
          x="1"
          y="-42"
          width="13"
          height="13"
          rx="3"
          transform="rotate(12 7 -36)"
          fill="#dfe8f4"
        />
      </g>
      <path
        d="M-20 -52H20M-13 -44L-10 -12"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.600"
        strokeLinecap="round"
      />
    </g>
  );
}

function Rain() {
  return (
    <>
      <g className="thing-blows-in">
        <path
          d="M-34 -42C-47 -42 -47 -57 -35 -58C-34 -68 -18 -71 -11 -64C-3 -72 16 -70 18 -61C26 -67 39 -60 36 -52C44 -50 42 -42 34 -42Z"
          fill="#8b9cb8"
        />
        <path
          d="M-34 -42C-40 -42 -43 -46 -42 -50C-30 -47 20 -46 41 -48C41 -44 38 -42 34 -42Z"
          fill="#75869f"
        />
      </g>
      {drops.map(([x, y]) => (
        <g key={x} className="thing-falls thing-falls-next">
          <path
            d="M0 -7C5 0 4 5 0 5S-5 0 0 -7Z"
            transform={`translate(${x} ${y})`}
            fill="#5fb0e5"
          />
        </g>
      ))}
    </>
  );
}

const drops = [
  [-26, -26],
  [-10, -14],
  [7, -27],
  [22, -13],
] as const;

function Umbrella() {
  return (
    <g className="thing-rises">
      <path d="M0 -4V-70" stroke="#a5652f" strokeWidth="3.400" strokeLinecap="round" />
      <path
        d="M0 -5Q0 0 5 -1"
        fill="none"
        stroke="#a5652f"
        strokeWidth="3.400"
        strokeLinecap="round"
      />
      <g className="thing-opens">
        <path
          d="M-42 -46C-40 -62 -21 -68 0 -68S40 -62 42 -46Q35 -51 28 -46Q21 -51 14 -46Q7 -51 0 -46Q-7 -51 -14 -46Q-21 -51 -28 -46Q-35 -51 -42 -46Z"
          fill="#7f6aa6"
        />
        <path d="M-14 -46Q-13 -62 0 -68Q13 -62 14 -46Q7 -51 0 -46Q-7 -51 -14 -46Z" fill="#a08bc4" />
      </g>
    </g>
  );
}

function Bag() {
  return (
    <g className="thing-is-put-down">
      <path
        d="M-3 -58C-9 -50 -20 -34 -21 -18L-18 -3H18L21 -18C20 -34 9 -50 3 -58Z"
        fill="#eef3fa"
        opacity=".72"
      />
      <path
        d="M5 -40C14 -39 18 -30 14 -22C10 -16 0 -13 -10 -14C-14 -16 -13 -19 -11 -22C-8 -25 -10 -29 -8 -34C-6 -39 0 -41 5 -40Z"
        fill="#ffb938"
      />
      <path
        d="M14 -22C10 -16 0 -13 -10 -14C-13 -15 -13 -17 -12 -19C-4 -18 8 -22 14 -31C16 -28 16 -25 14 -22Z"
        fill="#ee8f2a"
      />
      <path d="M-20 -18H20L17 0H-17Z" fill="#ffffff" />
      <path d="M-11 -16L-10 -2M0 -16V-2M11 -16L10 -2" stroke="#e9705a" strokeWidth="2.400" />
      <path d="M-22 -18H22" stroke="#ffffff" strokeWidth="4.400" strokeLinecap="round" />
      <path
        d="M-3 -58C-9 -50 -19 -36 -20 -21M3 -58C9 -50 19 -36 20 -21M-4 -70L0 -60L5 -71"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.600"
        strokeLinecap="round"
      />
      <circle cy="-59" r="4" fill="#ffdc70" />
    </g>
  );
}

function Plate() {
  return (
    <>
      <path d="M-32 -7H32Q27 0 15 0H-15Q-27 0 -32 -7Z" fill="#c9d6e8" />
      <path d="M-32 -7H32" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
    </>
  );
}

function Chilli({ isBehind = false }: ChilliProps) {
  return (
    <>
      <path
        d="M0 -7Q0 -11 3 -12"
        fill="none"
        stroke="#6b8a3e"
        strokeWidth="2.600"
        strokeLinecap="round"
      />
      <path
        d="M-4 -6C-6 2 -4 10 4 12C3 7 5 0 4 -6Q0 -9 -4 -6Z"
        fill={isBehind ? "#b83f2c" : "#e2583e"}
      />
      <path d="M-4.500 -5.500Q0 -10.500 4.500 -5.500Q0 -4 -4.500 -5.500Z" fill="#6b8a3e" />
    </>
  );
}

interface ChilliProps {
  /** In the darker red, so that one chilli stands out from the next. */
  isBehind?: boolean;
}
