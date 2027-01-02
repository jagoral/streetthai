import { Link, useNavigate, type HistoryState } from "@tanstack/react-router";
import { useRef, useState, type ComponentType } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { NavGlyph } from "../../components/nav-items.tsx";
import {
  RailPill,
  followPointer,
  railGlyphClassName,
  railItemClassName,
} from "../../components/side-rail.tsx";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import { cn } from "../../lib/utils.ts";
import type { RailSignInProps } from "./rail-sign-in.tsx";

export interface RailAccountProps {
  readonly connection: DbConnection;
  readonly billingApi: BillingApiClient;
  readonly clock: Clock;
  /** What Settings learns when it opens from here, such as the way back. */
  readonly state?: HistoryState;
  readonly loadSignIn?: () => Promise<ComponentType<RailSignInProps>>;
}

/**
 * The foot of the rail: signs in without leaving the screen, or opens the account. The window for it loads as
 * the pointer or the focus comes near, and where it cannot load, Settings signs in on its own stage.
 */
export function RailAccount({
  connection,
  billingApi,
  clock,
  state,
  loadSignIn = loadRailSignIn,
}: RailAccountProps) {
  const navigate = useNavigate();
  const session = useLearnerSession(billingApi.session);
  const [SignIn, setSignIn] = useState<ComponentType<RailSignInProps>>();
  const [isOpen, setIsOpen] = useState(false);
  const item = useRef<HTMLElement>(null);
  const holdItem = (element: HTMLElement | null) => {
    item.current = element;
  };
  const loadEarly = () => void loadSignIn().catch(() => undefined);
  async function openSignIn(): Promise<void> {
    try {
      const Loaded = await loadSignIn();
      setSignIn(() => Loaded);
      setIsOpen(true);
    } catch {
      await navigate({ to: "/settings", ...(state && { state }) });
    }
  }

  return (
    <>
      {session === null ? (
        <button
          ref={holdItem}
          type="button"
          onClick={() => void openSignIn()}
          onPointerEnter={loadEarly}
          onFocus={loadEarly}
          onPointerMove={followPointer}
          className={railItemClassName}
        >
          <PersonIcon />
          Sign in
        </button>
      ) : (
        <Link
          ref={holdItem}
          to="/settings/account"
          {...(state && { state })}
          activeProps={{}}
          onPointerMove={followPointer}
          className={cn(railItemClassName, quietWhenCurrentClassName)}
        >
          <PersonIcon />
          Account
        </Link>
      )}
      {SignIn !== undefined && (
        <SignIn
          connection={connection}
          billingApi={billingApi}
          clock={clock}
          item={item}
          open={isOpen}
          onOpenChange={setIsOpen}
        />
      )}
    </>
  );
}

/** While the account is open, Settings alone is marked in the rail. */
const quietWhenCurrentClassName =
  "aria-[current=page]:font-medium aria-[current=page]:text-muted-foreground aria-[current=page]:not-hover:[&_[data-rail-pill]]:bg-transparent aria-[current=page]:[&_[data-rail-pill]]:outline-0";

async function loadRailSignIn(): Promise<ComponentType<RailSignInProps>> {
  return (await import("./rail-sign-in.tsx")).RailSignIn;
}

function PersonIcon() {
  return (
    <>
      <RailPill />
      <NavGlyph strokeWidth={2} className={railGlyphClassName}>
        <circle cx="12" cy="8" r="3.75" />
        <path d="M5 20c.8-3.6 3.6-6 7-6s6.2 2.4 7 6" />
      </NavGlyph>
    </>
  );
}
