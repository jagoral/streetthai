import { useCallback, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { NavGlyph } from "../../components/nav-items.tsx";
import { SelectionPill } from "../../components/selection-pill.tsx";
import { useTheme, type Theme } from "../../components/theme-provider.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../components/ui/toggle-group.tsx";
import { useOneShotEnd } from "../../lib/one-shot.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";

export interface ThemeChoiceProps {
  /** What the Learner holds, as the other rows of the list call it. */
  device: "phone" | "device";
  /** The size, words and padding of the list it stands in. */
  className: string;
  /** The size of the value under the title, as in the other rows of the list. */
  detailClassName: string;
}

/**
 * The theme of this device: light, its own setting, or dark. A soft ball flows to the choice, and the
 * icon that the Learner presses answers with one act. The row is as tall as its longest value, so nothing
 * moves under the finger.
 */
export function ThemeChoice({ device, className, detailClassName }: ThemeChoiceProps) {
  const { theme, setTheme, isRead } = useTheme();
  const [act, setAct] = useState<IconAct | undefined>(undefined);
  const group = useRef<HTMLDivElement>(null);
  const names = { light: "Light", system: `Same as this ${device}`, dark: "Dark" } as const;

  useOneShotEnd(
    group,
    useCallback(() => setAct(undefined), []),
  );

  function startAct(option: Theme, { detail }: MouseEvent) {
    const isByKey = detail === 0;
    if (isByKey || prefersReducedMotion()) return;
    setAct((last) => ({ option, run: (last?.run ?? 0) + 1 }));
  }

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-3", className)}>
      <span className="flex min-w-0 flex-1 basis-20 flex-col text-balance">
        <span>Theme</span>
        <span
          aria-hidden="true"
          className={cn("grid text-ui-sm text-muted-foreground", detailClassName)}
        >
          {order.map((option) => (
            <span
              key={option}
              className={cn("col-start-1 row-start-1", option !== theme && "invisible")}
            >
              {names[option]}
            </span>
          ))}
        </span>
      </span>
      <ToggleGroup
        ref={group}
        aria-label="Theme"
        value={[theme]}
        onValueChange={(next) => {
          const picked = order.find((option) => next.includes(option));
          if (picked !== undefined) setTheme(picked);
        }}
        className="relative grid w-33 max-w-full shrink-0 grid-cols-3 gap-0 rounded-full bg-secondary dark:bg-card forced-colors:outline-1"
      >
        <SelectionPill
          key={isRead ? "read" : "unread"}
          current={order.indexOf(theme)}
          count={order.length}
          className="inset-0.75 bg-card shadow-[0_1px_3px_#112d4e33,0_0_0_0.5px_#112d4e1f] dark:bg-muted-foreground/45 dark:shadow-none"
        />
        {order.map((option) => (
          <ToggleGroupItem
            key={option}
            value={option}
            aria-label={names[option]}
            title={names[option]}
            data-option={option === theme ? undefined : ""}
            onMouseDown={keepFocus}
            onClick={(event) => startAct(option, event)}
            className="relative h-11 min-w-0 rounded-full p-0 text-muted-foreground transition-[scale,color] duration-120 ease-settle hover:bg-transparent hover:text-foreground active:scale-96 aria-pressed:bg-transparent aria-pressed:text-foreground motion-reduce:active:scale-100 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid forced-colors:focus-visible:outline-4"
          >
            <NavGlyph
              key={act?.option === option ? act.run : 0}
              strokeWidth={2}
              className={cn(
                "size-5.5",
                act?.option === option && [acts[option], "[animation-duration:400ms]"],
              )}
            >
              {glyph(option, option === theme)}
            </NavGlyph>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

interface IconAct {
  readonly option: Theme;
  /** Counts the presses, so that a new one starts the act from the beginning. */
  readonly run: number;
}

const order = ["light", "system", "dark"] as const satisfies readonly Theme[];

const acts = {
  light: "animate-act-turn",
  system: "animate-act-flip",
  dark: "animate-act-tilt",
} as const satisfies Record<Theme, string>;

function glyph(option: Theme, isChosen: boolean): ReactNode {
  const fill = isChosen ? "currentColor" : "none";
  switch (option) {
    case "light":
      return (
        <>
          <circle cx="12" cy="12" r="4.25" fill={fill} />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
        </>
      );
    case "system":
      return (
        <>
          <circle cx="12" cy="12" r="7.75" />
          <path
            d="M12 4.25a7.75 7.75 0 0 1 0 15.5z"
            fill="currentColor"
            fillOpacity={isChosen ? 1 : 0.65}
            stroke="none"
          />
        </>
      );
    case "dark":
      return <path d="M20.1 14.1A8.4 8.4 0 0 1 9.9 3.9a8.4 8.4 0 1 0 10.2 10.2z" fill={fill} />;
  }
}
