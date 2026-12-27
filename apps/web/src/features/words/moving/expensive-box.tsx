import { StandingCat } from "./standing-cat.tsx";
import { TwoPrices } from "./two-prices.tsx";

/** The coins for the second of two boxes pile up high. The mouth of the cat falls open, and then it shakes its head. */
export function ExpensiveBox() {
  return (
    <TwoPrices>
      <g transform="translate(26 -1) scale(.95)">
        <StandingCat>
          <g className="expensive-mouth">
            <ellipse cy="9" rx="8" ry="5" fill="#fdf0d8" />
            <ellipse cy="10" rx="3.500" ry="4.500" fill="#33201c" />
          </g>
          <path
            d="M-25 -12q-5 7 0 8.500q5 -1.500 0 -8.500M27 -10q-5 7 0 8.500q5 -1.500 0 -8.500"
            fill="#6fb1e0"
            className="expensive-sweat"
          />
        </StandingCat>
      </g>
    </TwoPrices>
  );
}
