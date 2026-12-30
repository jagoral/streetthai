export interface OpenPages {
  /** The pages that are shown, from the root on. */
  readonly matches: readonly OpenPage[];
  /** Where the address points, also while that page still loads. */
  readonly location: OpenPage;
}

interface OpenPage {
  readonly pathname: string;
}

/** The path of the page that is shown. The address changes before the next page is there. */
export function shownPath({ matches, location }: OpenPages): string {
  const { pathname } = matches.slice(1).at(-1) ?? location;
  return withoutSlash(pathname);
}

/** `/terms/` and `/terms` are one page. */
export function withoutSlash(path: string): string {
  return path.replace(/(?<=.)\/$/, "");
}
