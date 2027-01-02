import { Elephant } from "./elephant.tsx";
import { purple, Suitcase, SuitcaseHandle } from "./suitcase.tsx";

/** A small suitcase that bends the ground. The elephant pulls at it, and only the handle comes off. */
export function HeavySuitcase() {
  return (
    <>
      <path
        d="M-5 -19H10C21 -19 19 -6 29 -6H59C69 -6 67 -19 78 -19H200V20H-5Z"
        fill="var(--ground)"
      />
      <path
        d="M-5 -19H10C21 -19 19 -6 29 -6H59C69 -6 67 -19 78 -19H200"
        fill="none"
        stroke="var(--ground-edge)"
        strokeWidth="2.4"
      />
      <g className="heavy-earth">
        <path
          d="M9 -19H79C67 -17 69 -4 59 -4H29C19 -4 21 -17 9 -19Z"
          fill="var(--ground)"
          stroke="var(--ground)"
          strokeWidth="1.5"
        />
        <path d="M8 -19H80" stroke="var(--ground-edge)" strokeWidth="2.4" className="heavy-top" />
      </g>
      <g className="heavy-case">
        <g transform="translate(47 -6)">
          <Suitcase {...purple} />
        </g>
      </g>
      <g className="heavy-elephant">
        <g className="heavy-pull">
          <g transform="translate(118 -19) scale(.5) translate(-83 -141)">
            <Elephant />
          </g>
          <g className="heavy-broken">
            <SuitcaseHandle strap={purple.strap} />
          </g>
        </g>
      </g>
      <g className="heavy-case">
        <g className="heavy-handle">
          <g transform="translate(47 -6)">
            <SuitcaseHandle strap={purple.strap} />
          </g>
        </g>
      </g>
    </>
  );
}
