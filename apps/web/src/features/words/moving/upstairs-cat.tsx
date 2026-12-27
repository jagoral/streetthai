import { PlaceArrow } from "./place-arrow.tsx";
import { StandingCat } from "./standing-cat.tsx";
import { TwoFloors } from "./two-floors.tsx";

/** The cat goes up the stairs to the upper floor. Then it waves there. */
export function UpstairsCat() {
  return (
    <>
      <TwoFloors />
      <PlaceArrow d="M153 -14V-62M146 -54L153 -63L160 -54" />
      <g className="place-cat">
        <g transform="scale(.46)">
          <StandingCat />
        </g>
      </g>
    </>
  );
}
