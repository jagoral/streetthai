import filmCss from "./film.css?inline";

export function wearFilmStyle(signal: AbortSignal): void {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(filmCss);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  signal.addEventListener("abort", () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((other) => other !== sheet);
  });
}
