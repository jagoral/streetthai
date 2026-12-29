import type { ReactNode } from "react";

/** Heads around the point 0, about 40 wide. They look at the Learner and a little to the right. */
export function CatHead({ isStern = false }: CatHeadProps) {
  return (
    <>
      <path d="M-19 2C-24 -10 -24 -18 -21 -22C-15 -21 -8 -15 -3 -11Z" fill="#d9924a" />
      <path d="M17 2C22 -10 22 -18 20 -22C14 -21 7 -15 2 -11Z" fill="#d9924a" />
      <path d="M-17 -7C-20 -13 -20 -16 -18.500 -18C-15 -17 -11 -13 -9 -11Z" fill="#f3c3a5" />
      <ellipse rx="20" ry="16" fill="#f0b368" />
      <path
        d="M1 -15V-9.500M-4 -14.500V-10.500M6 -14.500V-10.500"
        stroke="#d9924a"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <ellipse cx="9" cy="6.500" rx="9" ry="6.800" fill="#fdf0d8" />
      <Eyes at={[2.5, -1.5]} and={[15, -1.5]} />
      {isStern && (
        <path
          d="M-1.500 -7L5 -5.500M18.500 -7L13 -5.500"
          stroke={ink}
          strokeWidth="1.500"
          strokeLinecap="round"
        />
      )}
      <ellipse cx="10.500" cy="3.200" rx="2.700" ry="2" fill="#d9705c" />
      <path
        d={isStern ? "M7.500 8.600H13.200" : "M6 7.500Q8.500 10 10.500 7.500Q12.500 10 15 7.500"}
        fill="none"
        stroke={ink}
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </>
  );
}

export interface CatHeadProps {
  isStern?: boolean;
}

export function RabbitHead() {
  return (
    <>
      <ellipse rx="18" ry="15.500" fill="#f4efec" />
      <ellipse cx="9" cy="5.500" rx="8.500" ry="6.500" fill="#ffffff" />
      <Eyes at={[2.5, -2]} and={[14.5, -2]} />
      <ellipse cx="-3" cy="4.500" rx="3.200" ry="2.200" fill="#f3b6b0" />
      <path d="M8 1.800H13L10.500 4.500Z" fill="#e0817b" />
      <path
        d="M6.500 7.500Q8.500 9.500 10.500 7Q12.500 9.500 14.500 7.500"
        fill="none"
        stroke={ink}
        strokeWidth="1.400"
        strokeLinecap="round"
      />
      <path d="M9.300 8.800H12V11.500H9.300Z" fill="#ffffff" stroke="#c9bfc0" strokeWidth=".7" />
    </>
  );
}

export interface BearHeadProps {
  /** Other eyes than the usual ones, such as closed ones. */
  eyes?: ReactNode;
}

export function BearHead({ eyes = <Eyes at={[2.5, -3]} and={[15, -3]} /> }: BearHeadProps) {
  return (
    <>
      <circle cx="-14" cy="-13" r="7" fill="#7d5238" />
      <circle cx="13" cy="-14" r="6.500" fill="#7d5238" />
      <circle cx="-14" cy="-13" r="3.500" fill="#d9a07c" />
      <circle cx="13" cy="-14" r="3.200" fill="#d9a07c" />
      <ellipse rx="20" ry="17" fill="#a06a48" />
      <ellipse cx="9" cy="6" rx="9.500" ry="7.500" fill="#efd3b3" />
      <ellipse cx="10.500" cy="2.500" rx="3.800" ry="2.800" fill={ink} />
      {eyes}
      <path
        d="M10.500 5V7.500M6.500 8Q8.500 10.500 10.500 8Q12.500 10.500 14.500 8"
        fill="none"
        stroke={ink}
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </>
  );
}

export function DogHead() {
  return (
    <>
      <ellipse rx="18" ry="15.500" fill="#e8dccb" />
      <path d="M-1 -15.500C10 -17 18 -9 18 0C12 3 2 0 -1 -6Z" fill="#8a6248" />
      <path d="M-12 -13C-24 -14 -27 4 -20 13C-13 15 -10 4 -8 -6Z" fill="#8a6248" />
      <ellipse cx="11" cy="5.500" rx="10" ry="7" fill="#fbf4ea" />
      <Eyes at={[2.5, -3]} and={[14.5, -3]} />
      <ellipse cx="14" cy="2" rx="3.800" ry="2.800" fill={ink} />
      <path
        d="M14 4.500V7M8 7.500Q11 10.500 14 7.300Q16 9.500 18 7.500"
        fill="none"
        stroke={ink}
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </>
  );
}

export function ChickHead() {
  return (
    <>
      <path d="M-3 -15C-7 -23 0 -25 0 -18C3 -25 9 -21 4 -14Z" fill="#e8a92c" />
      <circle r="16.500" fill="#fbd65c" />
      <Eyes at={[3, -3]} and={[13.5, -3]} />
      <ellipse cx="-1" cy="4" rx="3" ry="2" fill="#f5a96b" />
      <path d="M6 1.500C11 -1 18 1 20 4C16 7 9 8 6 6.500Z" fill="#ef8a34" />
      <path d="M7 4.200C12 4.500 16 4.500 20 4" fill="none" stroke="#b85f1c" strokeWidth="1.100" />
    </>
  );
}

export interface EyesProps {
  at: readonly [x: number, y: number];
  and?: readonly [x: number, y: number];
}

export function Eyes({ at, and }: EyesProps) {
  return [at, ...(and === undefined ? [] : [and])].map(([x, y]) => (
    <g key={x} transform={`translate(${x} ${y})`}>
      <ellipse rx="2.600" ry="3.200" fill={ink} />
      <circle cx=".9" cy="-1.200" r="1" fill="#ffffff" />
    </g>
  ));
}

export function TortoiseHead() {
  return (
    <>
      <ellipse rx="16" ry="14.500" fill="#c9c27a" />
      <ellipse cx="9" cy="5.500" rx="9" ry="6" fill="#dcd69b" />
      <Eyes at={[3, -3.5]} and={[13, -3.5]} />
      <ellipse cx="-2" cy="4" rx="2.800" ry="1.900" fill="#e0a77c" />
      <path
        d="M5 6.500Q10 9.500 15.500 6"
        fill="none"
        stroke="#6b6535"
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </>
  );
}

export function MouseHead() {
  return (
    <>
      <circle cx="-14" cy="-14" r="11" fill="#9a9db0" />
      <circle cx="13" cy="-15" r="10" fill="#9a9db0" />
      <circle cx="-14" cy="-14" r="6.500" fill="#eebfc0" />
      <circle cx="13" cy="-15" r="5.800" fill="#eebfc0" />
      <path
        d="M-17 1C-17 -12 -8 -16 1 -15C12 -14 22 -2 23 4C20 13 6 15 -4 14C-13 13 -17 9 -17 1Z"
        fill="#b5b8c8"
      />
      <Eyes at={[2, -3]} and={[12.5, -3]} />
      <ellipse cx="-3" cy="5" rx="3.200" ry="2.200" fill="#eebfc0" />
      <circle cx="22.500" cy="3" r="3" fill="#d9705c" />
      <path
        d="M10 9.500Q14 11.500 18 8.500"
        fill="none"
        stroke={ink}
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </>
  );
}

const ink = "#33201c";
