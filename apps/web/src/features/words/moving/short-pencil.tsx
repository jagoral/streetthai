import { Ant } from "./ant.tsx";

/** Two pencils of the same length, until one of them is so short that an ant can lift it. */
export function ShortPencil() {
  return (
    <>
      <ellipse cx="82" cy="-43" rx="66" ry="2.4" className="moving-shadow" />
      <g transform="translate(16 -52)">
        <Body coat="#7fb0dc" shade="#5c8fbe" />
        <Rubber />
        <Point />
      </g>
      <g className="short-shadow">
        <ellipse cx="82" cy="-7" rx="66" ry="2.4" className="moving-shadow" />
      </g>
      <g className="short-ant">
        <g transform="translate(31 -4) scale(-1.05 1.05)">
          <Ant />
        </g>
      </g>
      <g className="short-lift">
        <g transform="translate(16 -16)">
          <g className="short-body">
            <Body coat="#ffd257" shade="#dfa93a" />
          </g>
          <Rubber />
          <g className="short-point">
            <Point />
          </g>
        </g>
      </g>
    </>
  );
}

interface BodyProps {
  coat: string;
  shade: string;
}

function Body({ coat, shade }: BodyProps) {
  return (
    <>
      <rect x="12" y="-7" width="106" height="14" fill={coat} />
      <rect x="12" y="2.500" width="106" height="4.5" fill={shade} />
    </>
  );
}

function Rubber() {
  return (
    <>
      <rect x="0" y="-7" width="9" height="14" rx="3" fill="#f0a59b" />
      <rect x="6.500" y="-7" width="6" height="14" fill="#a9b5c6" />
    </>
  );
}

function Point() {
  return (
    <>
      <path d="M117.500 -7L132 -1Q133.500 0 132 1L117.500 7Z" fill="#f3dcb8" />
      <path d="M127.200 -3L132 -1Q133.500 0 132 1L127.200 3Z" fill="#5b4a4a" />
    </>
  );
}
