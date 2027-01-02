/**
 * The head of the cat around the point 0, in parts that turn it. It looks straight ahead until something moves them.
 * Another face has the same names for its parts, and then nothing else changes.
 */
export function CatFace() {
  return (
    <>
      <g data-part="ear-left">
        <path d="M-19 2C-23 -10 -23 -17 -21 -21C-15 -20 -8 -15 -3 -11Z" fill="#d9924a" />
      </g>
      <g data-part="ear-right">
        <path d="M19 2C23 -10 23 -17 21 -21C15 -20 8 -15 3 -11Z" fill="#d9924a" />
      </g>
      <ellipse rx="20" ry="16" fill="#f0b368" />
      <g fill="none" stroke="#d9924a" strokeWidth="2.2" strokeLinecap="round">
        <g data-part="cheek-left" opacity="0">
          <path d="M-17.4 3.2L-12.9 2.6M-15.8 7.6L-11.8 6" />
        </g>
        <g data-part="cheek-right" opacity="0">
          <path d="M17.4 3.2L12.9 2.6M15.8 7.6L11.8 6" />
        </g>
        <g data-part="stripes">
          <path d="M0 -15V-9M-5 -14V-10M5 -14V-10" />
        </g>
      </g>
      <g data-part="muzzle">
        <ellipse cy="6.5" rx="9" ry="7" fill="#fdf0d8" />
      </g>
      <g data-part="awake">
        <g data-part="eye-left">
          <circle cx="-8.5" cy="-2" r="2.9" fill="#33201c" />
          <circle cx="-7.6" cy="-3" r=".9" fill="#ffffff" />
        </g>
        <g data-part="eye-right">
          <circle cx="8.5" cy="-2" r="2.9" fill="#33201c" />
          <circle cx="9.4" cy="-3" r=".9" fill="#ffffff" />
        </g>
      </g>
      <g data-part="asleep" opacity="0">
        <path
          d="M-12 -2C-10 1 -7 1 -5 -2M5 -2C7 1 10 1 12 -2"
          fill="none"
          stroke="#33201c"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
      <g data-part="nose">
        <ellipse cy="3.5" rx="3" ry="2.2" fill="#d9705c" />
        <g data-part="smile">
          <path
            d="M-4 8Q-2 10 0 8Q2 10 4 8"
            fill="none"
            stroke="#33201c"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
        <g data-part="oh" opacity="0">
          <ellipse cy="9.3" rx="1.9" ry="2.3" fill="#33201c" />
        </g>
      </g>
    </>
  );
}
