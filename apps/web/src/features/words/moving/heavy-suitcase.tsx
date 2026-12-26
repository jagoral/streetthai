import { Elephant } from "./elephant.tsx";

const handle = "M-5 -18V-23H5V-18";

/** A small suitcase that bends the ground. The elephant pulls at it, and only the handle comes off. */
export function HeavySuitcase() {
  return (
    <>
      <path d="M-5 -19H10.500V20H-5ZM77.500 -19H200V20H77.500Z" fill="#cbdcc4" />
      <path d="M-5 -19H10M78 -19H200" stroke="#9db492" strokeWidth="2.4" />
      <path d="M10 -19H78" stroke="#9db492" strokeWidth="2.4" className="heavy-flat" />
      <g className="heavy-dent">
        <path d="M10 -19C21 -19 19 -6 29 -6H59C69 -6 67 -19 78 -19V4000H10Z" fill="#cbdcc4" />
        <path
          d="M10 -19C21 -19 19 -6 29 -6H59C69 -6 67 -19 78 -19"
          fill="none"
          stroke="#9db492"
          strokeWidth="2.4"
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g className="heavy-case">
        <g transform="translate(47 -6)">
          <rect x="-13" y="-18" width="26" height="18" rx="3" fill="#a08bc4" />
          <path d="M-13 -5H13V-3Q13 0 10 0H-10Q-13 0 -13 -3Z" fill="#7f6aa6" />
          <path d="M-7 -18V0M7 -18V0" stroke="#5d4a7a" strokeWidth="2.2" />
        </g>
      </g>
      <g className="heavy-elephant">
        <g className="heavy-pull">
          <g transform="translate(118 -19) scale(.5) translate(-83 -141)">
            <Elephant />
          </g>
          <g className="heavy-broken">
            <Handle />
          </g>
        </g>
      </g>
      <g className="heavy-case">
        <g className="heavy-handle">
          <g transform="translate(47 -6)">
            <Handle />
          </g>
        </g>
      </g>
    </>
  );
}

function Handle() {
  return <path d={handle} fill="none" stroke="#5d4a7a" strokeWidth="2.6" strokeLinejoin="round" />;
}
