import { CatFace } from "./cat-face.tsx";

const sheets = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

/** It types at its desk, and the pile of paper beside it grows, higher and higher. */
export function WorkCat() {
  return (
    <>
      <path d="M46 -26C44 -44 52 -50 66 -50S88 -44 86 -26Z" fill="#f0b368" />
      <path d="M61 -46L66 -41L71 -46L68.500 -38L71 -27H61L63.500 -38Z" fill="#e2583e" />
      <g className="work-head">
        <g transform="translate(66 -58)">
          <CatFace />
        </g>
      </g>
      <ellipse cx="42" cy="-28" rx="7" ry="5" fill="#f0b368" className="work-paw" />
      <ellipse cx="90" cy="-28" rx="7" ry="5" fill="#f0b368" className="work-paw work-paw-right" />
      <rect x="6" y="-24" width="154" height="7" rx="3" fill="#c9814a" />
      <path d="M18 -17V0M148 -17V0" stroke="#a5652f" strokeWidth="6" strokeLinecap="round" />
      <path
        d="M44 -44H88C90 -44 91 -43 91 -41L93 -24H39L41 -41C41 -43 42 -44 44 -44Z"
        fill="#93a2b8"
      />
      <circle cx="66" cy="-34" r="3" fill="#e4eaf3" />
      <g className="work-pile">
        {sheets.map((sheet) => (
          <g key={sheet} className={`work-sheet work-sheet-${sheet}`}>
            <rect
              x={114 + ((sheet * 7) % 5)}
              y={-29 - sheet * 5.5}
              width="32"
              height="5"
              rx="1"
              fill={sheet % 2 === 0 ? "#dfe8f4" : "#c3d3e8"}
            />
          </g>
        ))}
      </g>
    </>
  );
}
