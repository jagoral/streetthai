import desk from "../street-pictures/pictures/ploy-desk-tile.svg?raw";
import { partsIn } from "../street-pictures/drawing.tsx";
import { firstFiles } from "./first-files.ts";
import type { FirstScene } from "./first-scene.ts";

export interface FirstPictureProps {
  scene: FirstScene;
  /** What was drawn for this scene already. It stays, because a file that is asked for again can come a moment later. */
  drawn?: string | undefined;
}

/** The picture of *Today* before its page is there. `showScene` puts another one in its place before the first paint. */
export function FirstPicture({ scene: { files, camera, isEvening }, drawn }: FirstPictureProps) {
  const isWall = files[0]?.startsWith("gecko/") === true;
  return (
    <div className="absolute inset-0 overflow-hidden [container-type:size]">
      <div
        data-slot="first-camera"
        className="absolute top-0 left-0 w-full origin-top-left"
        style={{ aspectRatio: camera.ratio, scale: camera.scale, translate: camera.translate }}
        suppressHydrationWarning
      >
        <svg
          aria-hidden="true"
          data-slot="first-picture"
          data-street-light={isEvening && "evening"}
          viewBox={isWall ? "0 0 342 262" : "0 0 164 112"}
          className="size-full overflow-visible"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html:
              drawn ??
              files.map((name) => `<use href="${firstFiles[name]}#picture"></use>`).join(""),
          }}
        />
      </div>
    </div>
  );
}

/** The desk as it stands in the HTML, so that the first paint has its picture. The code for the browser leaves it out. */
export const deskInPage: string | undefined = import.meta.env.SSR ? partsIn(desk) : undefined;

/** What the page shows now, before React draws it anew. */
export function drawnInPage(): string | undefined {
  return document.querySelector('[data-slot="first-picture"]')?.innerHTML;
}
