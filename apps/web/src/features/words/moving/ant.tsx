const coat = "#6b3a33";

/** It stands on the line 0 and looks to the right. */
export function Ant() {
  return (
    <>
      <ellipse cx="0" cy="0" rx="14" ry="1.6" className="moving-shadow" />
      {[-4, -2, 0, 2, 4, 6].map((x) => (
        <g key={x} transform={`translate(${x / 1.4} -6)`}>
          <path
            d={`M0 0L${(x - 1) * 0.9} 6`}
            stroke={coat}
            strokeWidth="1.1"
            strokeLinecap="round"
            className="ant-leg"
          />
        </g>
      ))}
      <ellipse cx="-8" cy="-8" rx="5.5" ry="4.2" fill={coat} />
      <ellipse cx="0" cy="-7.500" rx="3.5" ry="3" fill="#854b40" />
      <g className="ant-head">
        <circle cx="8" cy="-10" r="4.2" fill={coat} />
        <path
          d="M9 -13.500q1 -5 5 -5M11 -12.500q3 -3 6 -2"
          fill="none"
          stroke={coat}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <g className="ant-eye">
          <circle cx="9.5" cy="-10.5" r="1.5" fill="#ffffff" />
          <circle cx="10" cy="-10.3" r=".8" fill="#1d2430" />
        </g>
      </g>
    </>
  );
}
