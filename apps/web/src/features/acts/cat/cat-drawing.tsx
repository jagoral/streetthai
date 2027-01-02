import { CatFace } from "./cat-face.tsx";

/** Everything behind what the cat holds. It stands on the point 0, 0, and a `CatActor` moves its parts. */
export function CatBehind() {
  return (
    <>
      <g stroke={dark} strokeWidth="5" strokeLinecap="round">
        {tail.map((name) => (
          <path key={name} d="M0 0V-3.9" data-part={name} />
        ))}
      </g>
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
