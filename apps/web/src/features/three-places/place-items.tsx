import type { ReactNode } from "react";
import type { NavItem } from "../../components/nav-items.tsx";
import { where } from "./where.ts";

const bubble =
  "M5 4.5h14A2.5 2.5 0 0 1 21.5 7v8a2.5 2.5 0 0 1-2.5 2.5h-7.5L7 21.5v-4H5A2.5 2.5 0 0 1 2.5 15V7A2.5 2.5 0 0 1 5 4.5Z";

const tiles = [
  { x: "3.5", y: "4" },
  { x: "13", y: "4" },
  { x: "3.5", y: "13" },
  { x: "13", y: "13" },
].map(({ x, y }) => <rect key={x + y} x={x} y={y} width="7.5" height="7" rx="2" />);

const cards = (
  <>
    <path d="M7 4h10" />
    <rect x="4" y="7" width="16" height="13" rx="2" />
  </>
);

const solid = { fill: "currentColor", strokeWidth: 1.5 } as const;

/** The three places, in the order of the bar and the rail. */
export const placeItems = [
  {
    label: "Today",
    to: where.today,
    act: "animate-act-tilt",
    outline: <path d={bubble} />,
    filled: (isOpening: boolean): ReactNode => (
      <path {...solid} d={bubble} className={hop(isOpening)} />
    ),
  },
  {
    label: "My days",
    to: where.days,
    act: "animate-act-tilt",
    outline: tiles,
    filled: (isOpening: boolean): ReactNode => (
      <g {...solid} className={hop(isOpening)}>
        {tiles}
      </g>
    ),
  },
  {
    label: "Phrases",
    to: where.phrases,
    act: "animate-act-tilt",
    outline: cards,
    filled: (isOpening: boolean): ReactNode => (
      <g {...solid} className={hop(isOpening)}>
        {cards}
      </g>
    ),
  },
] as const satisfies readonly NavItem[];

function hop(isOpening: boolean): string {
  return isOpening ? "origin-[12px_20px] motion-safe:animate-tab-hop" : "";
}
