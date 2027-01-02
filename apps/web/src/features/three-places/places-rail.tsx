import { useLocation, useRouteContext } from "@tanstack/react-router";
import { isOfSettings, settingsItem } from "../../components/nav-items.tsx";
import { RailTab, SideRail } from "../../components/side-rail.tsx";
import { useLastPlace } from "../../lib/came-from.tsx";
import { RailAccount } from "../account/rail-account.tsx";
import { placeItems } from "./place-items.tsx";
import { placeOf, where } from "./where.ts";

/**
 * The rail of the three places on a laptop, with the account and Settings at its foot. It stands beside their pages, and
 * beside every page that the Learner opened from them.
 */
export function PlacesRail() {
  const { billingApi, clock, db } = useRouteContext({ from: "__root__" });
  const path = useLocation({ select: ({ pathname }) => pathname });
  const href = useLocation({ select: (location) => location.href });
  const isInSettings = useLocation({ select: isOfSettings });
  const last = useLastPlace();
  const current = isInSettings ? -1 : placeOf(path);
  const name = placeItems[current]?.label ?? "";
  const fromHere = { cameFrom: isInSettings ? last : { name, href } };
  return (
    <SideRail
      items={placeItems}
      current={current}
      home={where.today}
      foot={
        <div className="flex flex-col gap-2">
          <RailAccount connection={db} billingApi={billingApi} clock={clock} state={fromHere} />
          <RailTab item={settingsItem} active={isInSettings} state={fromHere} />
        </div>
      }
    />
  );
}
