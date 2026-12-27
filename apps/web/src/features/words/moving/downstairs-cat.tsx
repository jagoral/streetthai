import { PlaceArrow } from "./place-arrow.tsx";
import { StandingCat } from "./standing-cat.tsx";
import { TwoFloors } from "./two-floors.tsx";

/** The cat goes down the stairs to the lower floor. Then it waves there. */
export function DownstairsCat() {
  return (
    <>
      <TwoFloors />
      <PlaceArrow d="M153 -62V-14M146 -22L153 -13L160 -22" />
      <g className="place-cat">
        <g transform="scale(.46)">
          <StandingCat />
        </g>
      </g>
    </>
  );
}
