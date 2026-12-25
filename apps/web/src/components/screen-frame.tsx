import type { ReactNode } from "react";
import { cn } from "../lib/utils.ts";

/** A header that stays at the top while its screen scrolls under it. Pass it as `headerClassName`. */
export const stayingHeaderClassName =
  "sticky top-[env(safe-area-inset-top,0px)] z-10 bg-background scroll-fade-top before:absolute before:inset-x-0 before:bottom-full before:h-[env(safe-area-inset-top,0px)] before:bg-background";

export interface ScreenFrameProps {
  slot: string;
  header?: ReactNode;
  headerClassName?: string;
  footer?: ReactNode;
  footerClassName?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Shared pushed-screen frame: full dynamic viewport height, safe-area padding on the top and
 * horizontal edges, a minimum-height header bar, flexible content body, and an optional sticky
 * bottom footer.
 */
export function ScreenFrame({
  slot,
  header,
  headerClassName,
  footer,
  footerClassName,
  className,
  children,
}: ScreenFrameProps) {
  return (
    <main
      data-slot={slot}
      className={cn(
        "flex min-h-dvh flex-col bg-background pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)] text-foreground wrap-anywhere",
        footer === undefined && "pb-[max(24px,env(safe-area-inset-bottom,0px))]",
        className,
      )}
    >
      <header
        className={cn(
          "flex min-h-13 shrink-0 items-center justify-between pr-2 pl-1.5",
          headerClassName,
        )}
      >
        {header}
      </header>
      {children}
      {footer !== undefined && (
        <div
          data-slot="screen-footer"
          className={cn(
            "sticky bottom-0 shrink-0 pb-[max(8px,env(safe-area-inset-bottom,0px))]",
            footerClassName,
          )}
        >
          {footer}
        </div>
      )}
    </main>
  );
}
