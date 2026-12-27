import { Box } from "./box.tsx";
import { Meadow } from "./meadow.tsx";
import { PlaceArrow } from "./place-arrow.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat hops from the box to the right of it, as the Learner sees it, and an arrow shows that way. Then it waves. */
export function RightCat() {
  return (
    <>
      <Meadow />
      <g transform="translate(83 -8)">
        <Box />
      </g>
      <PlaceArrow d="M112 -74H146M137 -82L147 -74L137 -66" />
      <g className="place-cat">
        <g transform="scale(.7)">
          <StandingCat />
        </g>
      </g>
    </>
  );
}
