import { Box } from "./box.tsx";
import { Meadow } from "./meadow.tsx";
import { PlaceArrow } from "./place-arrow.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat hops from the box to the left of it, as the Learner sees it, and an arrow shows that way. Then it waves. */
export function LeftCat() {
  return (
    <>
      <Meadow />
      <g transform="translate(83 -8)">
        <Box />
      </g>
      <PlaceArrow d="M54 -74H20M29 -82L19 -74L29 -66" />
      <g className="place-cat">
        <g transform="scale(-.7 .7)">
          <StandingCat />
        </g>
      </g>
    </>
  );
}
