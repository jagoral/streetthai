import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { TalkClock } from "../../daily-talk/talk-clock.ts";
import { playOnce } from "../parts-scene.ts";
import { SeaScene } from "./sea-scene.ts";

export interface SeaWaveProps {
  clock: TalkClock;
  /** Somebody speaks again, so the wave ends at once. */
  isHushed: boolean;
  onOver: () => void;
  /** As the picture under it has them. */
  viewBox: string;
  preserveAspectRatio: string;
  className?: string;
}

/**
 * The picture `days/sea` with a wave that comes once. It looks the same as that picture before the wave and after it, so
 * it can lie over it for just that long. The colours and the places are those of `tools/street-art/drawings/days.js`.
 */
export function SeaWave({ clock, isHushed, onOver, ...frame }: SeaWaveProps) {
  const [scene] = useState(() => new SeaScene());
  const drawing = useRef<SVGSVGElement>(null);
  const sand = useId();
  const tellOver = useEffectEvent(onOver);
  useLayoutEffect(() => {
    if (isHushed) scene.hurry();
  }, [isHushed, scene]);
  useEffect(() => {
    const within = drawing.current?.parentElement;
    if (!within) return;
    const thing = '[data-slot="sea-wave"]';
    return playOnce({ within, thing, scene, wait: 0, clock, onOver: () => tellOver() });
  }, [clock, scene]);
  return (
    <svg ref={drawing} aria-hidden="true" data-slot="sea-wave" {...frame}>
      <path d="M-60 -80H140V140H-60Z" style={{ fill: inks.wall }} />
      <path d="M-40 30H120V50H-40Z" style={{ fill: inks.sea }} />
      <path d="M-40 30H120V33H-40Z" style={{ fill: inks.far }} />
      <path d={sandPath} style={{ fill: inks.sand }} />
      <clipPath id={sand}>
        <path d={sandPath} />
      </clipPath>
      <g clipPath={`url(#${sand})`}>
        <path data-part="wet" opacity="0" style={{ fill: inks.wet }} />
      </g>
      <path data-part="water" opacity="0" style={{ fill: inks.sea }} />
      <path
        data-part="foam"
        opacity="0"
        fill="none"
        strokeWidth="1.7"
        strokeLinecap="round"
        style={{ stroke: inks.foam }}
      />
      <g transform="translate(-1 58) scale(.72) translate(44 -20) scale(.7)">
        <Sunshade />
      </g>
      <g transform="translate(-1 58) scale(.72) translate(62 -9) scale(.7) translate(0 -8)">
        <Sunbather />
      </g>
    </svg>
  );
}

const sandPath = "M-40 50L0 48Q20 42 40 45T72 44T120 44V140H-40Z";

/** One colour for each theme, as the switch in `street-pictures/pictures/themes.css` has it. */
const ink = (day: string, night: string) => `var(--street-day,${day})var(--street-night,${night})`;

const inks = {
  wall: ink("#e0e9f5", "#173e55"),
  sea: ink("#7cc4d6", "#1f6a80"),
  far: ink("#5aa9c0", "#174f63"),
  sand: ink("#f2e3c2", "#8a7550"),
  wet: ink("#dcc79b", "#6f5d3f"),
  foam: ink("#ffffff", "#dbeef2"),
  edge: ink("#637a40", "#5f7a40"),
} as const;

const coat = "#c9c27a";
const shade = "#aea55e";
const cloth = "#3f8fc0";

function Sunshade() {
  return (
    <>
      <path d="M0 24V-52" stroke="#a5714a" strokeWidth="3.2" strokeLinecap="round" />
      <path
        d="M-34 -36C-32 -62 32 -62 34 -36Q28 -41 22.7 -36Q17 -41 11.3 -36Q6 -41 0 -36Q-6 -41 -11.3 -36Q-17 -41 -22.7 -36Q-28 -41 -34 -36Z"
        fill="#e2584a"
      />
      <path
        d="M-11.3 -36C-12 -48 -6 -55 0 -55.5C6 -55 12 -48 11.3 -36Q6 -41 0 -36Q-6 -41 -11.3 -36ZM-34 -36C-32 -48 -22 -54 -12 -55C-20 -50 -23 -44 -22.7 -36Q-28 -41 -34 -36ZM34 -36C32 -48 22 -54 12 -55C20 -50 23 -44 22.7 -36Q28 -41 34 -36Z"
        fill="#ffffff"
      />
    </>
  );
}

/** It lies on its back, so its parts are drawn standing and turned by the scene. */
function Sunbather() {
  return (
    <>
      <g data-part="back" transform="rotate(-72)">
        <path d="M3 -31C-24 -37 -31 -12 -18 5C-10 10 0 6 3 2Z" style={{ fill: inks.edge }} />
        <path d="M1 -28C-18 -32 -24 -12 -15 1C-8 5 -2 2 1 0Z" fill="#7f9d5a" />
        <path d="M-9 -23L-3 -16L-6 -7L-14 -8L-17 -17Z" fill="#9ab872" />
        <Arm at="translate(5 -21) rotate(40)" bend={-150} colour={shade} />
      </g>
      <Leg side="far" colour={shade} turns={[-92, 22, 70]}>
        <path d="M0 0V9.3" stroke="#1d2430" strokeWidth="13" opacity=".1" />
      </Leg>
      <g data-part="belly" transform="rotate(-72)">
        <ellipse cy="-13" rx="11" ry="14" fill={coat} />
        <ellipse cx="4.5" cy="-12.5" rx="6" ry="9.5" fill="#e6e0ad" />
      </g>
      <Leg side="near" colour={coat} turns={[-108, 60, 48]} />
      <g data-part="front" transform="rotate(-72)">
        <path d="M-10.5 -6H10.5Q10 4 5 5H-5Q-10 4 -10.5 -6Z" fill={cloth} />
        <path d="M-10.5 -5.5H10.5" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        <g transform="translate(2 -25)">
          <g data-part="head" transform="rotate(44)">
            <g transform="translate(0 -9) scale(.8)">
              <HeadInSunglasses />
            </g>
          </g>
        </g>
        <Arm at="translate(-2 -20) rotate(60)" bend={-170} colour={coat} />
      </g>
    </>
  );
}

interface LegProps {
  side: "near" | "far";
  colour: string;
  /** Of the thigh, the shin and the foot while it lies there. */
  turns: readonly [number, number, number];
  children?: ReactNode;
}

function Leg({ side, colour, turns: [thigh, shin, foot], children }: LegProps) {
  return (
    <g data-part={`thigh-${side}`} transform={`rotate(${thigh})`}>
      <path d="M0 0V15" stroke={colour} strokeWidth="8" strokeLinecap="round" />
      <g transform="translate(0 15)">
        <g data-part={`shin-${side}`} transform={`rotate(${shin})`}>
          <path d="M0 0V13" stroke={colour} strokeWidth="7.4" strokeLinecap="round" />
          <g transform="translate(0 14)">
            <path
              data-part={`foot-${side}`}
              transform={`rotate(${foot})`}
              d="M-4.5 3.3V-1Q-4.5 -3.5 0 -3.5Q3 -3.5 5 -2Q10.5 -1 10.5 3.3Z"
              fill={colour}
            />
          </g>
        </g>
      </g>
      <path d="M0 0V9" stroke={cloth} strokeWidth="13" />
      <path d="M0 7.5V9.3" stroke="#ffffff" strokeWidth="13" />
      <circle r="6.5" fill={cloth} />
      {children}
    </g>
  );
}

interface ArmProps {
  at: string;
  bend: number;
  colour: string;
}

function Arm({ at, bend, colour }: ArmProps) {
  return (
    <g transform={at}>
      <path d="M0 0V10.5" stroke={colour} strokeWidth="6.2" strokeLinecap="round" />
      <g transform={`translate(0 10.5) rotate(${bend})`}>
        <path d="M0 0V8" stroke={colour} strokeWidth="5.8" strokeLinecap="round" />
        <circle cy="10.5" r="3.9" fill={colour} />
      </g>
    </g>
  );
}

function HeadInSunglasses() {
  return (
    <>
      <ellipse rx="16" ry="14.5" fill={coat} />
      <ellipse cx="9" cy="5.5" rx="9" ry="6" fill="#dcd69b" />
      <ellipse cx="-2" cy="4" rx="2.8" ry="1.9" fill="#e0a77c" />
      <path
        d="M5 6.5Q10 9.5 15.5 6"
        fill="none"
        stroke="#6b6535"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M-15 -5L18 -5" stroke="#33201c" strokeWidth="2" />
      <path d="M-3 -7H8Q9 2 3 2T-3 -7ZM10 -7H19Q20 1.5 15 1.5T10 -7Z" fill="#33201c" />
      <path d="M-1 -5L2 -5M12 -5L14 -5" stroke="#7f8aa3" strokeWidth="1.4" strokeLinecap="round" />
    </>
  );
}
