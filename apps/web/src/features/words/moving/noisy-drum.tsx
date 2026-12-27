import { Drum } from "./drum.tsx";
import { DrumSticks } from "./drum-sticks.tsx";
import { ListeningCat } from "./listening-cat.tsx";
import { StandingCat } from "./standing-cat.tsx";

/** The cat beats a drum with both paws, and another cat holds its ears shut. Then it beats even faster. */
export function NoisyDrum() {
  return (
    <>
      <ellipse cx="132" cy="-1" rx="20" ry="3" className="moving-shadow" />
      <ListeningCat />
      <g transform="translate(-34 0)">
        <ellipse cx="83" cy="-1" rx="30" ry="3" className="moving-shadow" />
        <g transform="translate(83 -14) scale(.95)">
          <StandingCat />
        </g>
        <g transform="translate(83 -2)">
          <g className="noisy-drum">
            <Drum />
          </g>
        </g>
        <DrumSticks />
      </g>
    </>
  );
}
