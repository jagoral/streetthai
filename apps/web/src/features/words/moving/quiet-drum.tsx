import { Drum } from "./drum.tsx";
import { DrumSticks } from "./drum-sticks.tsx";
import { ListeningCat } from "./listening-cat.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The drum is loud, and another cat holds its ears shut. Then the drum is still, and a leaf lands on it without a sound. */
export function QuietDrum() {
  return (
    <>
      <ellipse cx="137" cy="-1" rx="20" ry="3" className="moving-shadow" />
      <ListeningCat />
      <g transform="translate(-28 0)" className="quiet-drummer">
        <ellipse cx="83" cy="-1" rx="30" ry="3" className="moving-shadow" />
        <g transform="translate(83 -14) scale(.95)">
          <StandingCat>
            <path
              d="M13 25L1 11"
              stroke="#d9924a"
              strokeWidth="7"
              strokeLinecap="round"
              className="quiet-paw"
            />
          </StandingCat>
        </g>
        <g transform="translate(83 -2)">
          <Drum />
        </g>
        <DrumSticks />
        <g className="quiet-leaf">
          <path d="M88 -27C94 -35 105 -34 109 -28C103 -23 94 -22 88 -27Z" fill="#7f9d42" />
          <path d="M85 -26L104 -29" stroke="#5f7a2e" strokeWidth="1.500" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}
