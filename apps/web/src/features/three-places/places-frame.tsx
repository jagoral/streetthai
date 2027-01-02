import { useLocation, useRouteContext } from "@tanstack/react-router";
import { useRef, type ReactNode } from "react";
import { settingsItem } from "../../components/nav-items.tsx";
import { RailTab, SideRail } from "../../components/side-rail.tsx";
import { TabBar } from "../../components/tab-bar.tsx";
import { atOnce } from "../../lib/screen-change.ts";
import { useTabChange } from "../../lib/use-tab-change.ts";
import { RailAccount } from "../account/rail-account.tsx";
import { placeItems } from "./place-items.tsx";
import { tellAgain } from "./tapped-again.ts";
import { hasBar, isBehindPhrases, where } from "./where.ts";

export interface PlacesFrameProps {
  children: ReactNode;
}

/**
 * The frame of the three places: the bar on a phone, which stands on solid ground so that no text shines through it,
 * and the rail on a laptop, with the account and Settings at its foot. One phrase and one dish have keys of their own in
 * the place of the bar.
 */
export function PlacesFrame({ children }: PlacesFrameProps) {
  const { billingApi, clock, db } = useRouteContext({ from: "__root__" });
  const path = useLocation({ select: ({ pathname }) => pathname });
  const href = useLocation({ select: (location) => location.href });
  const screen = useRef<HTMLDivElement>(null);
  const current = placeOf(path);
  const name = placeItems[current]?.label ?? "";
  useTabChange(screen, current);
  return (
    <>
      <SideRail
        items={placeItems}
        current={current}
        foot={
          <div className="flex flex-col gap-2">
            <RailAccount connection={db} billingApi={billingApi} clock={clock} />
            <RailTab item={settingsItem} active={false} state={{ cameFrom: { name, href } }} />
          </div>
        }
      />
      <div
        data-learner-shell=""
        data-places=""
        className="group/shell [--tab-glass:var(--card)] lg:pl-24 lg:[--tab-clear:--spacing(8)] dark:[--tab-glass:#2b2b2d]"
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

function placeOf(path: string): number {
  const place = isBehindPhrases(path) ? where.phrases : path;
  const at = placeItems.findLastIndex(({ to }) => place === to || place.startsWith(`${to}/`));
  return Math.max(at, 0);
}
