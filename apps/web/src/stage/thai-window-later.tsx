import { useState, type ComponentProps, type ReactElement } from "react";
import { laterCode, WindowLater } from "../components/window-later.tsx";
import type { ThaiWindowProps } from "./thai-window.tsx";

export interface ThaiWindowLaterProps extends Omit<
  ThaiWindowProps,
  "trigger" | "open" | "onOpenChange"
> {
  trigger: ReactElement<ComponentProps<"button">>;
}

/** `ThaiWindow`, whose code loads once the page can be used. */
export function ThaiWindowLater({ trigger, onOpen, ...content }: ThaiWindowLaterProps) {
  const [open, setOpen] = useState(false);
  return (
    <WindowLater
      code={thaiWindow}
      trigger={trigger}
      open={open}
      onOpenChange={(next) => {
        if (next) onOpen?.();
        setOpen(next);
      }}
    >
      {(ThaiWindow, window) => <ThaiWindow {...content} {...window} />}
    </WindowLater>
  );
}

const thaiWindow = laterCode(async () => (await import("./thai-window.tsx")).ThaiWindow);
