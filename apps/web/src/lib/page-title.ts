/**
 * The title of a page, for the browser's tab, its history and a screen reader. `name` is what the page is
 * called on the screen, in English. Without one, as for something that is not there, the title of the app stays.
 */
export function pageTitle(name: string | undefined) {
  return name === undefined ? {} : { meta: [{ title: `${name} · StreetThai` }] };
}
