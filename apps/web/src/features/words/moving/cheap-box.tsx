import { StandingCat } from "./standing-cat.tsx";
import { TwoPrices } from "./two-prices.tsx";

/** One coin is enough for the first of two boxes. Then the cat hops to it and lays its paw on it. */
export function CheapBox() {
  return (
    <TwoPrices>
      <g className="place-cat">
        <g transform="scale(.8)">
          <StandingCat />
        </g>
      </g>
    </TwoPrices>
  );
}
