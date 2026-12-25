import { designTokens, type ThemeName } from "@streetthai/ui";
import { logoPaths } from "./logo-paths.ts";

/** What a launch image needs from the window. */
export interface LaunchPage {
  readonly document: Document;
  /** Only Safari says whether the page is the installed app. */
  readonly navigator: { readonly standalone?: boolean; readonly maxTouchPoints: number };
  readonly screen: Pick<Screen, "width" | "height">;
  readonly devicePixelRatio: number;
}

/**
 * Gives an iPhone or an iPad the image it shows while the installed app opens: the logo on the ground of
 * the app. iOS reads it from the page when the Learner adds the app to the Home Screen, takes only an image
 * of its exact size, and ignores the manifest here. So the page draws it for this one screen, once light
 * and once dark. Other browsers, and the installed app itself, get none.
 */
export function offerLaunchImages(page: LaunchPage): void {
  const { navigator, document, screen, devicePixelRatio: ratio } = page;
  if (navigator.standalone !== false) return;
  if (navigator.maxTouchPoints === 0 || document.querySelector(`link[rel="${rel}"]`)) return;
  const width = Math.min(screen.width, screen.height) * ratio;
  const height = Math.max(screen.width, screen.height) * ratio;
  // PLATFORM: iOS shows `apple-touch-startup-image` only on a page with this tag.
  const capable = document.createElement("meta");
  capable.name = "apple-mobile-web-app-capable";
  capable.content = "yes";
  document.head.append(capable);
  for (const theme of ["light", "dark"] as const) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    drawLaunchImage(canvas, theme, logoWidth * ratio);
    const link = document.createElement("link");
    link.rel = rel;
    link.media = `(prefers-color-scheme: ${theme})`;
    link.href = canvas.toDataURL("image/png");
    document.head.append(link);
  }
}

const rel = "apple-touch-startup-image";

/** In CSS px, on every screen. */
const logoWidth = 112;

/** The box of the ink in `logoPaths`, without the wave. */
const ink = { x: 16, y: 23, width: 88, height: 70 };

function drawLaunchImage(canvas: HTMLCanvasElement, theme: ThemeName, size: number): void {
  const context = canvas.getContext("2d");
  if (context === null) return;
  const { background, foreground, brandRed } = designTokens[theme].color;
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(size / ink.width, size / ink.width);
  context.translate(-ink.x - ink.width / 2, -ink.y - ink.height / 2);
  const shapes = [
    { color: foreground, path: new Path2D(logoPaths.letter) },
    { color: brandRed, path: new Path2D(logoPaths.ball) },
  ];
  for (const { color, path } of shapes) {
    context.fillStyle = color;
    context.fill(path);
  }
}
