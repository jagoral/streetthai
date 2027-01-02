import { cn } from "../../lib/utils.ts";

export interface StallPictureProps {
  /** The dishes whose pictures stand on the counter, so that a drink that is gone is missing here too. */
  drinks: readonly string[];
  /** Its size and corners. */
  className: string;
}

/** The drinks stall: the cart of the Topic "Street food" with the drinks that it sells. It is only for the eye. */
export function StallPicture({ drinks, className }: StallPictureProps) {
  return (
    <svg
      aria-hidden="true"
      data-slot="stall-picture"
      viewBox="0 0 160 160"
      className={cn("shrink-0", className)}
    >
      <rect width="160" height="160" fill="var(--picture-rose)" />
      <rect y="122" width="160" height="38" fill="var(--picture-rose2)" />
      <ellipse cx="80" cy="151" rx="60" ry="4" fill="var(--picture-rose3)" />
      <rect x="77.5" y="46" width="5" height="60" fill="#93a2b8" />
      <path d="M16 51C21 21 49 8 80 8S139 21 144 51Z" fill="#2f9a78" />
      <path
        d="M42 51C44 26 62 9 80 8C98 9 116 26 118 51H93C93 33 88 15 80 8C72 15 67 33 67 51Z"
        fill="#fdf0d8"
      />
      <path d="M80 8C111 8 139 21 144 51H118C116 26 98 9 80 8Z" fill="#237e67" />
      <circle cx="80" cy="7" r="3.3" fill="#237e67" />
      {places.map((x, at) => {
        const drink = drinks[at];
        return drink !== undefined && <Cup key={x} x={x} drink={drink} />;
      })}
      <rect x="20" y="111" width="120" height="29" rx="3.5" fill="#c3cfe0" />
      <rect x="20" y="127" width="120" height="13" rx="3.5" fill="#93a2b8" />
      <rect x="15" y="104" width="130" height="8" rx="3.5" fill="#e4ebf5" />
      {wheels.map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="140" r="9" fill="var(--picture-k)" />
          <circle cx={cx} cy="140" r="5" fill="#c3cfe0" />
          <circle cx={cx} cy="140" r="1.7" fill="var(--picture-k)" />
        </g>
      ))}
    </svg>
  );
}

interface CupProps {
  x: number;
  drink: string;
}

/** A drink in a clear cup on the counter, in few colours, so that it is known at the size of a row. */
function Cup({ x, drink }: CupProps) {
  const isMango = drink === "mango-smoothie";
  return (
    <g data-drink={drink} transform={`translate(${x} 104) scale(0.9)`}>
      <path d="M4-40L7-52" fill="none" stroke="#e9836b" strokeWidth="4" strokeLinecap="round" />
      <path d="M-16-42H16L12-2Q12 0 10 0H-10Q-12 0-12-2Z" fill="#eef3fa" />
      <path
        d="M-14.8-34H14.8L12-2Q12 0 10 0H-10Q-12 0-12-2Z"
        fill={isMango ? "#ffd83d" : "#e28b4b"}
      />
      <path
        d="M6-34H14.8L12-2Q12 0 10 0H2C5-10 7-22 6-34Z"
        fill={isMango ? "#e0c42c" : "#c97436"}
      />
      {isMango ? (
        <>
          <path
            d="M10-3C7-10 13-15 18-20C24-26 34-23 33-14C32-5 25 1 18 1C14 1 11 0 10-3Z"
            fill="#f2a33a"
          />
          <path d="M24-23C31-25 34-20 33-14C32-9 29-5 26-3C29-10 29-17 24-23Z" fill="#e2703a" />
          <path d="M25-23C24-30 30-34 36-32C36-26 32-22 25-23Z" fill="#637a40" />
        </>
      ) : (
        <>
          <rect x="-11" y="-31" width="9" height="9" rx="2" fill="#fdf0d8" />
          <rect x="1" y="-27" width="9" height="9" rx="2" fill="#f8dfbd" />
        </>
      )}
      <rect x="-18" y="-46" width="36" height="6" rx="2.5" fill="#93a2b8" />
    </g>
  );
}

const places = [46, 108] as const;
const wheels = [46, 114] as const;
