import { teaGlass } from "./tea-glass.ts";

export function FirstGlass() {
  return (
    <>
      {(["wide", "tall"] as const).map((shape) => (
        <svg
          key={shape}
          data-glass={shape}
          className="first-glass"
          viewBox="0 -172 200 372"
          aria-hidden="true"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: drawnOnServer(shape) }}
        />
      ))}
    </>
  );
}

function drawnOnServer(shape: "wide" | "tall"): string {
  return import.meta.env.SSR ? teaGlass(shape) : "";
}
