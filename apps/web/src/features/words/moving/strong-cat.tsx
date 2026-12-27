import { FallingLeaf } from "./falling-leaf.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat lifts a heavy barbell over its head, with a smile. Then it hops with it, and one leaf more is nothing to it. */
export function StrongCat() {
  return (
    <>
      <ellipse cx="83" cy="-1" rx="40" ry="3" className="moving-shadow" />
      <g className="strong-hop">
        <g transform="translate(83 -1) scale(.8)">
          <StandingCat />
        </g>
        <g className="strong-barbell">
          <path d="M37 -14H129" stroke="#506e98" strokeWidth="4" strokeLinecap="round" />
          <rect x="42" y="-28" width="9" height="28" rx="3" fill="#33425c" />
          <rect x="52" y="-23" width="6" height="18" rx="2" fill="#6488b8" />
          <rect x="115" y="-28" width="9" height="28" rx="3" fill="#33425c" />
          <rect x="108" y="-23" width="6" height="18" rx="2" fill="#6488b8" />
          <g fill="#d9924a">
            <ellipse cx="68" cy="-14" rx="4" ry="3.500" className="strong-paw-left" />
            <ellipse cx="98" cy="-14" rx="4" ry="3.500" className="strong-paw-right" />
          </g>
          <g transform="translate(83 -16)">
            <FallingLeaf />
          </g>
        </g>
      </g>
    </>
  );
}
