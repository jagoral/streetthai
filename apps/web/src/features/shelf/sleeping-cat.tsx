import { LyingCat } from "../words/moving/lying-cat.tsx";
import { ShelfDrawing, Table, Wall } from "./shelf-drawing.tsx";

/** What the shelf shows when nothing plays. Nothing in it moves. */
export function SleepingCat() {
  return (
    <ShelfDrawing pose="still">
      <Wall ink="leaf" />
      <Table from={18} to={282} top={80} legs={60} />
      <g data-slot="sleeping-cat" transform="translate(150 80)">
        <LyingCat />
      </g>
    </ShelfDrawing>
  );
}
