import { Box } from "./box.tsx";
import { Meadow } from "./meadow.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat hops right beside the box. It lays its paw on the lid, and then it hops once. */
export function BesideCat() {
  return (
    <>
      <Meadow />
      <g transform="translate(96 -8) scale(1.35)">
        <Box />
      </g>
      <g className="place-cat">
        <g transform="scale(.78)">
          <StandingCat />
        </g>
      </g>
    </>
  );
}
