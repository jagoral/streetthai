import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { useBarJoinsPage } from "../../components/use-bar-joins-page.ts";
import { cn } from "../../lib/utils.ts";

export interface SettingsScreenProps {
  slot: string;
  /** What stands at the bottom. */
  action?: ReactNode;
  /** Whether `action` stays in view while the page scrolls, unless large text makes it too tall. */
  keepsAction?: boolean;
  children: ReactNode;
}

/** A screen that a Settings row opens, with a way back to Settings. */
export function SettingsScreen({
  slot,
  action,
  keepsAction = false,
  children,
}: SettingsScreenProps) {
  const { bar, joinsPage } = useBarJoinsPage();
  return (
    <ScreenFrame
      slot={slot}
      headerClassName="px-3"
      header={
        <Link to="/settings" aria-label="Back to Settings" className={iconButtonClassName}>
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      footerClassName={cn(
        "bg-background px-6 pt-4 pb-[max(34px,env(safe-area-inset-bottom,0px))]",
        joinsPage || !keepsAction ? "static" : "scroll-fade-bottom",
      )}
      footer={
        action === undefined ? undefined : (
          <div ref={bar} className="mx-auto w-full max-w-128">
            {action}
          </div>
        )
      }
    >
      <div className="mx-auto flex w-full max-w-140 flex-1 flex-col px-6">{children}</div>
    </ScreenFrame>
  );
}
