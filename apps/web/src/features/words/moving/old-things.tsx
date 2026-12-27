import { Chair } from "./chair.tsx";
import { Spark } from "./spark.tsx";
import { purple, Suitcase, SuitcaseHandle } from "./suitcase.tsx";

const worn = { coat: "#b9a99c", shade: "#9a897c", strap: "#7a6a5e" };

/** Years go by for the chair of "new" while the word lasts. Then they go by for its suitcase. */
export function OldThings() {
  return (
    <>
      <ellipse cx="116" cy="-5" rx="28" ry="3" className="moving-shadow" />
      <ellipse cx="44" cy="-5" rx="27" ry="3" className="moving-shadow" />
      <g className="old-chair">
        <g transform="translate(116 -5)">
          <Chair seat="#c4a79b" frame="#a18a80" isOld />
          <g className="old-worn-chair">
            <Web x={-14} y={-20} />
          </g>
        </g>
        <g className="old-new old-new-chair">
          <g transform="translate(116 -5)">
            <Chair seat="#e9836b" frame="#cf6650" />
          </g>
        </g>
      </g>
      <g className="old-case">
        <g transform="translate(44 -5) scale(1.75)">
          <g className="old-worn-case">
            <g transform="translate(5 -18) rotate(38) translate(-5 18)">
              <SuitcaseHandle strap={worn.strap} />
            </g>
          </g>
          <Suitcase {...worn} />
          <path
            d="M-4 -13L1 -12L0 -8L-5 -9Z"
            fill="#d8b98a"
            stroke="#7a6a5e"
            strokeWidth=".7"
            strokeDasharray="1.2 1"
          />
          <path
            d="M12.500 -14L9.500 -12L11 -9.500M-12.500 -9L-10 -7.500"
            fill="none"
            stroke="#6f625b"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </g>
        <g className="old-new old-new-case">
          <g transform="translate(44 -5) scale(1.75)">
            <SuitcaseHandle strap={purple.strap} />
            <Suitcase {...purple} />
          </g>
        </g>
      </g>
      <g className="old-spark old-new-chair">
        <Spark x={148} y={-68} size={9} />
      </g>
      <g className="old-spark old-new-case">
        <Spark x={12} y={-52} size={8} />
      </g>
      <g className="old-dust old-dust-chair">
        <g transform="translate(116 -5)">
          <Dust />
        </g>
      </g>
      <g className="old-dust old-dust-case">
        <g transform="translate(44 -5)">
          <Dust />
        </g>
      </g>
    </>
  );
}

interface WebProps {
  x: number;
  y: number;
}

/** A spider web in the corner under the seat. */
function Web({ x, y }: WebProps) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M1 1L16 2M1 1L12 10M1 1L3 14M7 1.500Q7 5 5 5.500Q3 7 1.500 7M12 1.800Q11 7 9 7.500Q6 11 2.300 11"
      fill="none"
      stroke="#9aa3b0"
      strokeWidth=".9"
      strokeLinecap="round"
    />
  );
}

function Dust() {
  return (
    <path
      d="M-31 -4q-8 0 -8 -6q1 -6 7 -5q3 -6 9 -3q6 1 4 8q-3 6 -12 6ZM23 -7q-6 -3 -2 -8q2 -5 8 -3q5 -4 9 1q6 2 3 8q-3 5 -9 3q-5 3 -9 -1Z"
      fill="#cfc8c0"
    />
  );
}
