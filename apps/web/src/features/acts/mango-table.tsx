import { useId } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { TablePose } from "./acts.ts";
import { CatArms, CatBehind, CatHead } from "./cat/cat-drawing.tsx";
import styles from "./mango-table.css?inline";
import { Mango } from "./mango.tsx";
import { useStage } from "./stage.ts";
import { TableStage } from "./table-stage.ts";

export interface MangoTableProps {
  pose: TablePose;
  motion: RideMotion;
}

/**
 * A mango on the Learner's own table, and the cat that does what their line says. It lies over the small wall of the
 * gecko, in the coordinates of that picture, and stands nearer where the picture is high enough for it.
 */
export function MangoTable({ pose, motion }: MangoTableProps) {
  const drawing = useStage(createTable, pose, motion);
  const edge = useId();
  const { isThere, likes, refusals, pile, piles, moving } = pose;
  return (
    <>
      <style href="mango-table" precedence="acts">
        {styles}
      </style>
      <svg
        ref={drawing}
        aria-hidden="true"
        data-slot="mango-table"
        data-there={isThere}
        data-holds={likes > 0}
        data-refuses={likes === 0 && refusals > 0}
        data-moves={moving}
        viewBox="0 0 342 262"
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <clipPath id={`${edge}-cat`}>
            <path d="M-400 -400H400V0H-400Z" />
          </clipPath>
          <clipPath id={`${edge}-paws`}>
            <path d="M-400 -400H400V2.5H-400Z" />
          </clipPath>
        </defs>
        <g className="table-legs">
          <path d="M168 212L165 240H172L176 212ZM248 212L251 240H244L240 212Z" />
        </g>
        <g className="table-near">
          <g transform="translate(180 206) scale(.84)">
            <g className="table-cat" clipPath={`url(#${edge}-cat)`}>
              <CatBehind />
            </g>
            <g data-stands="mango" className="table-mango">
              <Mango hasLeaf />
            </g>
            <g className="table-head" clipPath={`url(#${edge}-cat)`}>
              <CatHead />
            </g>
          </g>
          <rect x="158" y="206" width="100" height="8" rx="3" className="table-top" />
          <g transform="translate(180 206) scale(.84)">
            <g className="table-arms" clipPath={`url(#${edge}-paws)`}>
              <CatArms />
            </g>
            {Array.from({ length: pile }, (_, place) => (
              <g key={`${piles} ${place}`} data-slot="fallen-mango" opacity="0">
                <Mango />
              </g>
            ))}
          </g>
        </g>
      </svg>
    </>
  );
}

const createTable = () => new TableStage();
