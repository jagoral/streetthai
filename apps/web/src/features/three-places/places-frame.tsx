import { useLocation } from "@tanstack/react-router";
import { useRef, useState, type ReactNode } from "react";
import { TabBar } from "../../components/tab-bar.tsx";
import { atOnce } from "../../lib/screen-change.ts";
import { useTabChange } from "../../lib/use-tab-change.ts";
import { placeItems } from "./place-items.tsx";
import { PlacesRail } from "./places-rail.tsx";
import { tellAgain } from "./tapped-again.ts";
import { hasBar, isInPlaces, placeOf, where } from "./where.ts";

export interface PlacesFrameProps {
  children: ReactNode;
}

/**
 * The frame of the three places: the bar on a phone, which stands on solid ground so that no text shines through it,
 * and the rail on a laptop, with the account and Settings at its foot. One phrase and one dish have keys of their own in
 * the place of the bar. While a page outside still loads, the bar stays as it is.
 */
export function PlacesFrame({ children }: PlacesFrameProps) {
  const ahead = useLocation({ select: ({ pathname }) => pathname });
  const [path, setPath] = useState(ahead);
  if (ahead !== path && isInPlaces(ahead)) setPath(ahead);
  const screen = useRef<HTMLDivElement>(null);
  const current = placeOf(path);
  useTabChange(screen, current);
  return (
    <>
      <PlacesRail />
      <div
        data-learner-shell=""
        data-places=""
        className="group/shell [--tab-glass:var(--card)] lg:pl-24 lg:[--tab-clear:--spacing(8)] landing:pl-0 landing:[--tab-clear:0px] dark:[--tab-glass:#2b2b2d]"
      >
        <div className="overflow-x-clip">
          <div ref={screen} data-slot="tab-screen">
            {children}
          </div>
        </div>
        {hasBar(path) && (
          <>
            {path !== where.today && (
              <div
                aria-hidden="true"
                data-slot="tab-fade"
                className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(var(--tab-clear)+16px)] bg-linear-to-b from-transparent to-background to-88% sideways:h-(--tab-clear) lg:hidden"
              />
            )}
            <TabBar
              items={placeItems}
              current={current}
              change={atOnce}
              onTap={(tab) => {
                if (placeItems[tab]?.to === path) tellAgain();
              }}
            />
          </>
        )}
      </div>
    </>
  );
}
