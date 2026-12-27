import { Meadow } from "./meadow.tsx";
import { OpenBox } from "./open-box.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat hops out of the open box and stands beside it. Then it waves, and the box stays empty. */
export function OutsideCat() {
  return (
    <>
      <Meadow />
      <g transform="translate(60 -5) scale(1.2)">
        <OpenBox>
          <g className="outside-in">
            <g transform="translate(0 -13) scale(.667)">
              <StandingCat />
            </g>
          </g>
        </OpenBox>
      </g>
      <g className="outside-out">
        <g className="place-cat">
          <g transform="scale(.8)">
            <StandingCat />
          </g>
        </g>
      </g>
    </>
  );
}
