import type { ReactNode } from "react";

export type TalkIconName = keyof typeof icons;

export interface TalkIconProps {
  name: TalkIconName;
  className: string;
}

/** The line signs of a talk. The words beside them say what they mean. */
export function TalkIcon({ name, className }: TalkIconProps) {
  const { strokeWidth = 2, drawing }: IconDrawing = icons[name];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawing}
    </svg>
  );
}

interface IconDrawing {
  readonly strokeWidth?: number;
  readonly drawing: ReactNode;
}

const bubble =
  "M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7l-4 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5";
const speaker = "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z";

const icons = {
  help: {
    strokeWidth: 2.3,
    drawing: <path d="M8.8 9.2a3.3 3.3 0 1 1 4.9 2.9c-1.1.6-1.7 1.3-1.7 2.5M12 18.2h.01" />,
  },
  slower: {
    drawing: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 6v6l3.5 2" />
      </>
    ),
  },
  quiet: {
    drawing: (
      <path d="M9.5 5H19a1.5 1.5 0 0 1 1.5 1.5V15M17 17h-5l-4 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5M4 3l16 18" />
    ),
  },
  talk: { drawing: <path d={bubble} /> },
  sound: {
    drawing: <path d={`${speaker}M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11`} />,
  },
  soundOff: { drawing: <path d={`${speaker}M16 9.5l5 5M21 9.5l-5 5`} /> },
  firstWord: {
    drawing: (
      <>
        <path strokeWidth="4" d="M3.5 12H10" />
        <path strokeWidth="3.4" d="M15.5 12h.01M20.5 12h.01" />
      </>
    ),
  },
  earlier: { drawing: <path d="M15 18l-6-6 6-6" /> },
  later: { drawing: <path d="M9 6l6 6-6 6" /> },
  arrow: { drawing: <path d="M5 12h13M13 7l5 5-5 5" /> },
} as const satisfies Readonly<Record<string, IconDrawing>>;
