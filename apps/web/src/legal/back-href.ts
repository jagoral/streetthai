/**
 * `sessionStorage` key under which the app stores its current URL before it opens a legal page
 * with the `?from=app` marker.
 */
export const legalReturnStorageKey = "streetthai:legal-return";

/**
 * Where a legal page's Back link goes: the stored app URL when the page was opened with
 * `?from=app` and that URL stays on this site, otherwise "/".
 */
export function resolveBackHref(search: string, storedReturnUrl: string | null): string {
  const fromApp = new URLSearchParams(search.split("#")[0]).get("from") === "app";
  if (!fromApp || storedReturnUrl === null || !isSameSitePath(storedReturnUrl)) return "/";
  return storedReturnUrl;
}

function isSameSitePath(url: string): boolean {
  return url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\");
}
