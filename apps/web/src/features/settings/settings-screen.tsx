import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";

export interface SettingsScreenProps {
  slot: string;
  /** One button that stays at the bottom. */
  action?: ReactNode;
  children: ReactNode;
}

/** A screen that a Settings row opens, with a way back to Settings. */
export function SettingsScreen({ slot, action, children }: SettingsScreenProps) {
  return (
    <ScreenFrame
      slot={slot}
      headerClassName="px-3"
      header={
        <Link
          to="/settings"
          aria-label="Back to Settings"
          className="flex size-11 items-center justify-center rounded-full"
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
      footerClassName="static bg-background px-6 pt-4 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
      footer={
        action === undefined ? undefined : <div className="mx-auto w-full max-w-128">{action}</div>
      }
    >
      <div className="mx-auto flex w-full max-w-140 flex-1 flex-col px-6">{children}</div>
    </ScreenFrame>
  );
}
