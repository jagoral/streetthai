import { Chair } from "./chair.tsx";
import { Spark } from "./spark.tsx";

/** Years go by for the chair of "new". Then a butterfly sits down on it, and that is nearly too much. */
export function OldChair() {
  return (
    <>
      <ellipse cx="83" cy="-5" rx="28" ry="3" className="moving-shadow" />
      <g className="old-lean">
        <g transform="translate(83 -5)">
          <Chair seat="#c4a79b" frame="#a18a80" isOld />
        </g>
        <g className="old-new">
          <g transform="translate(83 -5)">
            <Chair seat="#e9836b" frame="#cf6650" />
          </g>
        </g>
      </g>
      <g className="old-spark">
        <Spark x={112} y={-62} size={6} />
        <Spark x={57} y={-66} size={4.5} />
      </g>
      <path
        d="M52 -9q-8 0 -8 -6q1 -6 7 -5q3 -6 9 -3q6 1 4 8q-3 6 -12 6ZM106 -12q-6 -3 -2 -8q2 -5 8 -3q5 -4 9 1q6 2 3 8q-3 5 -9 3q-5 3 -9 -1Z"
        className="old-dust"
      />
      <g className="old-butterfly">
        <g transform="translate(83 -69)">
          <g className="old-wing">
            <path d="M0 0Q-9 -12 -11 -3Q-11 3 0 1Q-9 9 -3 9Q1 8 0 1Z" fill="#f4ab95" />
          </g>
          <g transform="scale(-1 1)">
            <g className="old-wing">
              <path d="M0 0Q-9 -12 -11 -3Q-11 3 0 1Q-9 9 -3 9Q1 8 0 1Z" fill="#e98f76" />
            </g>
          </g>
          <path
            d="M0 -4V6M0 -4L-3 -8M0 -4L3 -8"
            stroke="#7a4238"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      </g>
    </>
  );
}
