import { useSyncExternalStore } from "react";

const moments = ["With the voice", "Just after"] as const;

type Moment = (typeof moments)[number];

let chosen: Moment = moments[0];
const listeners = new Set<() => void>();

/** Whether the pictures of the sample wait until the voice is over. */
export function useIsJustAfter(): boolean {
  return useMoment() === moments[1];
}

// SHORTCUT: only on the sample page, so that the owner can compare both; delete before a merge.
export function SampleSwitch() {
  const moment = useMoment();
  return (
    <div
      role="group"
      aria-label="When the picture moves"
      className="fixed top-3 right-4 z-50 flex rounded-full bg-secondary p-1"
    >
      {moments.map((one) => (
        <button
          key={one}
          type="button"
          aria-pressed={one === moment}
          onClick={() => {
            chosen = one;
            for (const hear of listeners) hear();
          }}
          className="min-h-9 rounded-full px-3.5 text-ui-sm whitespace-nowrap touch-control aria-pressed:bg-card aria-pressed:font-semibold"
        >
          {one}
        </button>
      ))}
    </div>
  );
}

function useMoment(): Moment {
  return useSyncExternalStore(
    (hear) => {
      listeners.add(hear);
      return () => listeners.delete(hear);
    },
    () => chosen,
    () => moments[0],
  );
}
