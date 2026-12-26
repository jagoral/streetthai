import { Chair } from "./chair.tsx";
import { Duck } from "./duck.tsx";
import { Spark } from "./spark.tsx";

const newSparks = [
  [136, -64, 7],
  [84, -66, 5.5],
] as const;
const duckSparks = [[14, -46, 6]] as const;

/** The duck uncovers a shining chair with its label still on. Then it turns round, and has one too. */
export function NewChair() {
  return (
    <>
      <ellipse cx="108" cy="-5" rx="26" ry="3" className="moving-shadow" />
      <g transform="translate(108 -5)">
        <Chair seat="#e9836b" frame="#cf6650" />
      </g>
      <g className="new-label">
        <g transform="translate(122 -48)">
          <Label />
        </g>
      </g>
      <g className="new-heap">
        <path
          d="M52 -5L56 -13L64 -10L69 -16L78 -11L86 -12L89 -5L82 -3L75 -5L67 -3L60 -5Z"
          fill="#c9d7ea"
          stroke="#c9d7ea"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M57 -12L62 -5M69 -15L67 -6L73 -9M79 -10L77 -6"
          fill="none"
          stroke="#8fa5c6"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g className="new-cloth">
        <path
          d="M88 -66Q108 -74 128 -66Q132 -38 133 -4Q127 -9 121 -4Q114 -9 108 -4Q102 -9 95 -4Q89 -9 83 -4Q84 -38 88 -66Z"
          fill="#c9d7ea"
        />
        <path
          d="M98 -64Q96 -34 95 -7M117 -64Q120 -34 121 -7"
          fill="none"
          stroke="#a3b5d0"
          strokeWidth="1.8"
        />
      </g>
      <g className="new-duck">
        <ellipse cx="34" cy="-5" rx="17" ry="2.6" className="moving-shadow" />
        <g className="new-turn">
          <g transform="translate(34 -17) scale(.44)">
            <Duck>
              <g className="new-own-label">
                <path
                  d="M1 -11Q14 1 31 -11"
                  fill="none"
                  stroke="#76869f"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <g transform="translate(15 -5) scale(2)">
                  <Label />
                </g>
              </g>
            </Duck>
          </g>
        </g>
      </g>
      {newSparks.map(([x, y, size]) => (
        <g key={x} className="new-spark">
          <Spark x={x} y={y} size={size} />
        </g>
      ))}
      {duckSparks.map(([x, y, size]) => (
        <g key={x} className="new-duck-spark">
          <Spark x={x} y={y} size={size} />
        </g>
      ))}
    </>
  );
}

function Label() {
  return (
    <g transform="rotate(12)">
      <path d="M0 0Q2 4 3 6" stroke="#76869f" strokeWidth="1.2" fill="none" />
      <path
        d="M-2 9L3 5L8 9V20H-2Z"
        fill="#ffffff"
        stroke="#8d9bb0"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="3" cy="9" r="1.2" fill="#8d9bb0" />
      <path d="M.5 13H5.500M.5 16.500H4" stroke="#8d9bb0" strokeWidth="1.2" />
    </g>
  );
}
