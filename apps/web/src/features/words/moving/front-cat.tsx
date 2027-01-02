import { Box } from "./box.tsx";
import { Meadow } from "./meadow.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat hops in front of a big box. Then it waves there. */
export function FrontCat() {
  return (
    <>
      <Meadow />
      <ellipse cx="92" cy="-13" rx="42" ry="4" fill="var(--ground-shade)" />
      <g transform="translate(92 -14) scale(2)">
        <Box />
      </g>
      <g className="place-cat">
        <g transform="scale(.72)">
          <StandingCat />
        </g>
      </g>
    </>
  );
}
