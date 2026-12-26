/** What the page says when it stays incomplete. It must not need the app. */
export const incompletePage = {
  message: "StreetThai did not load completely. Please reload the page.",
  offline:
    "StreetThai did not load completely, because there is no connection. Please reload the page when you are online again.",
  button: "Reload",
} as const;

/**
 * Helps a page whose app never starts because one of its files is missing, as while a new version replaces
 * the old one. It loads the page again once. A page that was already loaded again says so instead, with a
 * button, and so does one without a connection. The browser itself knows whether this page is a reload, so
 * there is no circle, also where storage is blocked.
 *
 * It runs from the HTML before any other script and must stay complete in itself: `loadingScript` sends its
 * source. Once the app runs, the app speaks about its own errors.
 */
export function watchLoading(words: typeof incompletePage): void {
  let isTold = false;

  function tell(message: string): void {
    const box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.dataset["slot"] = "incomplete-page";
    box.style.cssText =
      "position:fixed;z-index:100;top:calc(env(safe-area-inset-top,0px) + 12px);left:12px;right:12px;max-width:30rem;margin:0 auto;padding:16px 20px;border-radius:24px;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:12px;align-items:center;font:400 1rem/1.5 system-ui,sans-serif;background:var(--card,Canvas);color:var(--card-foreground,CanvasText);box-shadow:0 4px 24px rgb(0 0 0/.24)";
    const text = document.createElement("p");
    text.style.cssText = "margin:0;flex:1 1 12rem";
    text.textContent = message;
    const button = document.createElement("button");
    button.type = "button";
    button.style.cssText =
      "min-height:44px;padding:0 20px;border:0;border-radius:22px;font:500 1rem/1.5 system-ui,sans-serif;cursor:pointer;background:var(--primary,CanvasText);color:var(--primary-foreground,Canvas)";
    button.textContent = words.button;
    button.addEventListener("click", () => location.reload());
    box.append(text, button);
    document.body.append(box);
  }

  async function help(): Promise<void> {
    if (isTold) return;
    isTold = true;
    const answer = await fetch(location.href, { method: "HEAD", cache: "no-store" }).catch(
      () => undefined,
    );
    const [visit] = performance.getEntriesByType("navigation");
    const isFirstLoad = visit instanceof PerformanceNavigationTiming && visit.type !== "reload";
    if (answer === undefined) tell(words.offline);
    else if (answer.ok && isFirstLoad) location.reload();
    else tell(words.message);
  }

  addEventListener(
    "error",
    ({ target }) => {
      if (document.documentElement.dataset["hydrated"] === "true") return;
      const isScript = target instanceof HTMLScriptElement && target.type === "module";
      const isStyle = target instanceof HTMLLinkElement && target.rel === "stylesheet";
      if (isScript || isStyle) void help();
    },
    { capture: true },
  );
  addEventListener("DOMContentLoaded", () => {
    const styles = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')];
    if (styles.some(({ sheet }) => sheet === null)) void help();
  });
}

/** The script for the HTML of every page. */
export const loadingScript = `(${watchLoading.toString()})(${JSON.stringify(incompletePage)})`;
