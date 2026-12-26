import { Tortoise } from "./tortoise.tsx";

/** It races past a tortoise. Then it races back, and the tortoise is blown head over heels. */
export function FastDog() {
  return (
    <>
      <path
        d="M30 -54H92M14 -44H96M40 -34H92"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        stroke="#93a5c4"
        className="fast-lines"
      />
      <g className="fast-tortoise">
        <g className="fast-spin">
          <g transform="translate(60 -5) scale(.66)">
            <Tortoise />
          </g>
        </g>
      </g>
      <g transform="translate(107 -4) scale(.56)">
        <g className="fast-shadow">
          <ellipse cx="26" cy="0" rx="40" ry="5" className="moving-shadow" />
        </g>
        <g className="fast-run">
          <g className="fast-turn">
            <g className="fast-lean">
              <path
                d="M3 -52C-12 -56 -20 -66 -17 -80"
                fill="none"
                stroke="#b9783c"
                strokeWidth="8"
                strokeLinecap="round"
                className="fast-tail"
              />
              <Leg x={13} coat="#b9783c" className="fast-leg" />
              <Leg x={45} coat="#b9783c" className="fast-leg fast-leg-front" />
              <path d="M12 -61H38C60 -61 60 -25 38 -25H12C-10 -25 -10 -61 12 -61Z" fill="#e0a15e" />
              <path d="M-3 -33H53C49 -27 44 -25 38 -25H12C6 -25 1 -27 -3 -33Z" fill="#b9783c" />
              <Leg x={4} coat="#e0a15e" paw="#f6e3c4" className="fast-leg" />
              <Leg x={34} coat="#e0a15e" paw="#f6e3c4" className="fast-leg fast-leg-front" />
              <g transform="translate(54 -72)">
                <g className="fast-look">
                  <DogHead />
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </>
  );
}

interface LegProps {
  x: number;
  coat: string;
  paw?: string;
  className?: string;
}

function Leg({ x, coat, paw, className }: LegProps) {
  return (
    <g transform={`translate(${x} -36)`}>
      <g className={className}>
        <path d="M-6 0H6V31C6 34.5 3.5 36 0 36S-6 34.5 -6 31Z" fill={coat} />
        {paw !== undefined && <path d="M-6 29H6V31C6 34.5 3.5 36 0 36S-6 34.5 -6 31Z" fill={paw} />}
      </g>
    </g>
  );
}

function DogHead() {
  return (
    <>
      <ellipse cx="0" cy="2" rx="28" ry="24" fill="#e0a15e" />
      <g className="fast-ear">
        <path d={dogEar} fill="#b9783c" />
      </g>
      <g transform="scale(-1 1)">
        <g className="fast-ear">
          <path d={dogEar} fill="#b9783c" />
        </g>
      </g>
      <path d="M-5 17H5V25C5 33 -5 33 -5 25Z" fill="#e5806f" className="fast-tongue" />
      <ellipse cx="0" cy="11" rx="13" ry="10" fill="#f6e3c4" />
      <ellipse cx="0" cy="6.5" rx="4.6" ry="3.3" fill="#33201c" />
      <path
        d="M0 10V13M-5.8 13C-4 17 -1 17 0 13C1 17 4 17 5.8 13"
        fill="none"
        stroke="#6d5139"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {[-11, 11].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-4" r="3.6" fill="#33201c" />
          <circle cx={x + 1.2} cy="-5.3" r="1.1" fill="#ffffff" />
        </g>
      ))}
    </>
  );
}

const dogEar = "M-17 -14C-31 -18 -36 -2 -33 13C-31 21 -23 19 -20 9Z";
