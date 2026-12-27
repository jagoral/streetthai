import { Chair } from "./chair.tsx";
import { Spark } from "./spark.tsx";
import { purple, Suitcase, SuitcaseHandle } from "./suitcase.tsx";

/** A cloth flies off a shining chair with its label still on. Then another flies off a new suitcase. */
export function NewThings() {
  return (
    <>
      <ellipse cx="116" cy="-5" rx="26" ry="3" className="moving-shadow" />
      <ellipse cx="44" cy="-5" rx="27" ry="3" className="moving-shadow" />
      <g transform="translate(116 -5)">
        <Chair seat="#e9836b" frame="#cf6650" />
      </g>
      <g className="new-label new-label-chair">
        <g transform="translate(130 -48) scale(1.25)">
          <Label />
        </g>
      </g>
      <g transform="translate(44 -5) scale(1.75)">
        <SuitcaseHandle strap={purple.strap} />
        <Suitcase {...purple} />
      </g>
      <g className="new-label new-label-case">
        <g transform="translate(52 -42) scale(1.25)">
          <Label />
        </g>
      </g>
      <g className="new-cloth new-cloth-chair">
        <path
          d="M96 -66Q116 -74 136 -66Q140 -38 141 -4Q135 -9 129 -4Q122 -9 116 -4Q110 -9 103 -4Q97 -9 91 -4Q92 -38 96 -66Z"
          fill="#c9d7ea"
        />
        <path
          d="M106 -64Q104 -34 103 -7M125 -64Q128 -34 129 -7"
          fill="none"
          stroke="#a3b5d0"
          strokeWidth="1.8"
        />
      </g>
      <g className="new-cloth new-cloth-case">
        <path
          d="M23 -46Q44 -54 65 -46Q69 -28 70 -4Q64 -9 57 -4Q50 -9 44 -4Q38 -9 31 -4Q24 -9 18 -4Q19 -28 23 -46Z"
          fill="#c9d7ea"
        />
        <path
          d="M34 -45Q32 -26 31 -7M54 -45Q56 -26 57 -7"
          fill="none"
          stroke="#a3b5d0"
          strokeWidth="1.8"
        />
      </g>
      <g className="new-spark new-spark-chair">
        <Spark x={148} y={-68} size={9} />
        <Spark x={90} y={-72} size={6.5} />
      </g>
      <g className="new-spark new-spark-case">
        <Spark x={12} y={-52} size={8} />
        <Spark x={70} y={-56} size={6} />
      </g>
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
