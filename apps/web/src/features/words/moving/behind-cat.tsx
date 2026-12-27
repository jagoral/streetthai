import { Box } from "./box.tsx";
import { Meadow } from "./meadow.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat hops behind a big box, and only its head can be seen. Then it looks out at the side. */
export function BehindCat() {
  return (
    <>
      <Meadow />
      <g className="place-cat">
        <g transform="scale(.8)">
          <StandingCat />
        </g>
      </g>
      <g transform="translate(92 -4) scale(1.35)">
        <Box />
      </g>
    </>
  );
}
