import type { ReactNode } from "react";

export interface ThreeKeysProps {
  left: ReactNode;
  right: ReactNode;
  children: ReactNode;
}

/** Three keys at the thumb. Where the text is very large they stand in the page and scroll with it. */
export function ThreeKeys({ left, right, children }: ThreeKeysProps) {
  return (
    <div
      data-slot="three-keys"
      className="grid min-h-43 shrink-0 touch-control grid-cols-[1fr_112px_1fr] items-start justify-items-center px-3 pt-1.5 pb-[max(26px,env(safe-area-inset-bottom,0px))] @max-[17.5rem]:min-h-0"
    >
      <div className="w-full">{left}</div>
      {children}
      <div className="w-full">{right}</div>
    </div>
  );
}
