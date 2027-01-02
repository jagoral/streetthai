import { CatFace } from "./cat-face.tsx";

export interface CatBehindProps {
  /** Adds the back of a cat that lies down, which only the channel `lie` shows. */
  canLie?: boolean;
}

/** Everything behind what the cat holds. It stands on the point 0, 0, and a `CatActor` moves its parts. */
export function CatBehind({ canLie = false }: CatBehindProps) {
  return (
    <>
      <g stroke={dark} strokeWidth="5" strokeLinecap="round">
        {tail.map((name) => (
          <path key={name} d="M0 0V-3.9" data-part={name} />
        ))}
      </g>
      {canLie && (
        <g data-part="loaf">
          <path d="M-26 0C-28 -20 -6 -28 15 -27C37 -25 49 -14 48 0Z" fill={coat} />
          <path
            d="M12 -27C13 -22 12 -18 10 -15M24 -25.5C25 -20 24 -16 22 -13M35 -20.5C36 -16 35 -12 33 -9"
            fill="none"
            stroke={dark}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      )}
      <g stroke={coat} strokeWidth="8" strokeLinecap="round">
        <path d="M0 0V-9" data-part="leg-left" />
        <path d="M0 0V-9" data-part="leg-right" />
      </g>
      <g fill={coat}>
        <ellipse rx="6" ry="3" data-part="foot-left" />
        <ellipse rx="6" ry="3" data-part="foot-right" />
        <ellipse cy="-19" rx="13" ry="9.5" data-part="hips" />
        <ellipse cy="-9.5" rx="12" ry="12" data-part="chest" />
      </g>
      <ellipse rx="7.5" ry="8.5" fill="#fdf0d8" data-part="belly" />
    </>
  );
}

/** Its head, which lies over what it holds. */
export function CatHead() {
  return (
    <g data-part="head">
      <CatFace />
    </g>
  );
}

/** Its arms, which lie around what it holds. */
export function CatArms() {
  return (
    <g stroke={dark} strokeWidth="6" strokeLinecap="round">
      {(["left", "right"] as const).map((side) => (
        <g key={side}>
          <path d="M0 0V9" data-part={`upper-arm-${side}`} />
          <path d="M0 0V8" data-part={`lower-arm-${side}`} />
          <ellipse rx="3.9" ry="3.5" fill={dark} stroke="none" data-part={`paw-${side}`} />
        </g>
      ))}
    </g>
  );
}

/** The pieces of its tail, from the body to the tip. */
export const tail = [
  "tail-0",
  "tail-1",
  "tail-2",
  "tail-3",
  "tail-4",
  "tail-5",
  "tail-6",
  "tail-7",
] as const;

const coat = "#f0b368";
const dark = "#d9924a";
