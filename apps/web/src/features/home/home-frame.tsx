import type { ReactNode } from "react";
import { DeviceMarks } from "../../components/device-marks.tsx";
import { LogoMark } from "../../components/logo-mark.tsx";

export interface HomeFrameProps {
  /** The way to another Topic, at the top right. */
  chooseTopic: ReactNode;
  children: ReactNode;
}

/** What stands around Home on a phone, whatever it shows. */
export function HomeFrame({ chooseTopic, children }: HomeFrameProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col sideways:max-w-180 bg-background pt-[env(safe-area-inset-top,0px)] pr-[max(24px,env(safe-area-inset-right,0px))] pb-(--tab-clear) pl-[max(24px,env(safe-area-inset-left,0px))] text-foreground">
      <DeviceMarks />
      <header className="flex min-h-13 shrink-0 flex-wrap items-center justify-between gap-4">
        <h1 tabIndex={-1} className="outline-none">
          <LogoMark className="h-7 w-auto" />
          <span className="sr-only">StreetThai</span>
        </h1>
        {chooseTopic}
      </header>
      {children}
    </main>
  );
}
