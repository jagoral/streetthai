import { Meadow } from "./meadow.tsx";
import { OpenBox } from "./open-box.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat hops into the open box and looks out of it. Then it goes down, and only its eyes and ears can be seen. */
export function InsideCat() {
  return (
    <>
      <Meadow />
      <g transform="translate(96 -5) scale(1.15)">
        <OpenBox>
          <g transform="scale(.87)">
            <g className="place-cat">
              <g transform="scale(.68)">
                <StandingCat />
              </g>
            </g>
          </g>
        </OpenBox>
      </g>
    </>
  );
}
