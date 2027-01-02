import { Outlet, useLocation } from "@tanstack/react-router";
import { useRef } from "react";
import { AppFrame } from "../src/components/app-shell.tsx";
import { SideRail } from "../src/components/side-rail.tsx";
import { TabBar } from "../src/components/tab-bar.tsx";
import { placeItems } from "../src/features/three-places/place-items.tsx";
import { placeOf } from "../src/features/three-places/where.ts";
import { useTabChange } from "../src/lib/use-tab-change.ts";

/** The bar and the rail of the three places around a page, without the stores that `PlacesFrame` needs for the account. */
export function PlacesShell() {
  const current = placeOf(useLocation({ select: ({ pathname }) => pathname }));
  const screen = useRef<HTMLDivElement>(null);
  useTabChange(screen, current);
  return (
    <AppFrame rail={<SideRail items={placeItems} current={current} />}>
      <div data-learner-shell="" className="group/shell lg:[--tab-clear:--spacing(8)]">
        <div ref={screen} data-slot="tab-screen">
          <Outlet />
        </div>
        <TabBar items={placeItems} current={current} />
      </div>
    </AppFrame>
  );
}
