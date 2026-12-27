import { Elephant } from "./elephant.tsx";

/** Its trunk is in a glass of water, and the water goes down until the glass is empty. */
export function DrinkElephant() {
  return (
    <>
      <ellipse cx="32" cy="-3" rx="21" ry="2.600" className="moving-shadow" />
      <ellipse cx="106" cy="-3" rx="54" ry="4" className="moving-shadow" />
      <path d="M10 -33H56L52 -3H14Z" fill="#e4eef8" />
      <clipPath id="drink-glass">
        <path d="M12 -31H54L50.500 -5H15.500Z" />
      </clipPath>
      <g transform="translate(8 -132) scale(.920)">
        <g className="drink-body">
          <Elephant />
        </g>
      </g>
      <g clipPath="url(#drink-glass)">
        <rect x="10" y="-29" width="46" height="26" fill="#5aa9e0" className="drink-water" />
      </g>
      <path
        d="M10 -33L14 -3H52L56 -33"
        fill="none"
        stroke="#a9c4de"
        strokeWidth="2.600"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16.500 -26L18 -12" stroke="#ffffff" strokeWidth="2.600" strokeLinecap="round" />
    </>
  );
}
