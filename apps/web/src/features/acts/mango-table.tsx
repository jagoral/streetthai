import { CatFace } from "../words/moving/cat-face.tsx";
import { CatBody } from "./cat-body.tsx";
import { Mango } from "./mango.tsx";
import { pilePlaces } from "./pile-places.ts";
import { pileSizes, type TablePose } from "./acts.ts";
import styles from "./mango-table.css?inline";

export interface MangoTableProps {
  pose: TablePose;
}

/**
 * A mango on the Learner's own table, and the cat that does what their line says. It lies over the small wall of the
 * gecko, in the coordinates of that picture.
 */
export function MangoTable({ pose }: MangoTableProps) {
  const { likes, nods, refusals, pile, before, piles, moving } = pose;
  const isHolding = likes > 0;
  const isBuried = pile === pileSizes.at(-1);
  return (
    <>
      <style href="mango-table" precedence="acts">
        {styles}
      </style>
      <svg
        aria-hidden="true"
        data-slot="mango-table"
        data-holds={isHolding}
        data-refuses={!isHolding && refusals > 0}
        data-moves={moving}
        data-eyes={isBuried ? "wide" : isHolding ? "shut" : "half"}
        viewBox="0 0 342 262"
        className="absolute inset-0 size-full"
      >
        <path
          d="M168 212L164 252H171L176 212ZM248 212L252 252H245L240 212Z"
          className="table-legs"
        />
        <g transform="translate(180 206) scale(.84)">
          <g className="table-cat">
            <CatBody />
            <g key={`${nods} ${likes}`} className="table-cat-head">
              <g transform="translate(0 -46) scale(.86)">
                <CatFace />
                <HalfLids />
              </g>
            </g>
          </g>
        </g>
        <rect x="158" y="206" width="100" height="8" rx="3" className="table-top" />
        <g className="table-mango">
          <g key={likes} className="table-mango-held">
            <Mango hasLeaf />
          </g>
        </g>
        <g transform="translate(180 206) scale(.84)">
          <g className="table-cat">
            <path d="M-10 -30V-16" className="table-arm table-arm-left" />
            <path d="M10 -30V-16" className="table-arm table-arm-right" />
          </g>
        </g>
        {pilePlaces.slice(0, pile).map(([x, y], place) => (
          <g key={`${piles} ${place}`} transform={`translate(${218 + x} ${198 - y})`}>
            <g
              data-slot="fallen-mango"
              data-falls={place >= before}
              style={{ animationDelay: `${(place - before) * 60}ms` }}
            >
              <g transform={`rotate(${((place * 47) % 50) - 25}) scale(.5)`}>
                <Mango />
              </g>
            </g>
          </g>
        ))}
      </svg>
    </>
  );
}

/** They hang half down: the cat has seen this before. */
function HalfLids() {
  return (
    <g className="table-lids cat-features">
      <path d="M-12.500 -6H-4.500V-2.300H-12.500ZM4.500 -6H12.500V-2.300H4.500Z" fill="#f0b368" />
      <path
        d="M-12 -2.300H-5M5 -2.300H12"
        stroke="#33201c"
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </g>
  );
}
