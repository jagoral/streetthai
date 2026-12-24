/**
 * Marks the page with `data-pointer` from the start, and from each press of the pointer, until a key
 * moves the focus. A browser shows the focus ring when a page takes the focus itself, and after any key,
 * such as Space or a screenshot shortcut, even on what was clicked; with the mark, a list row can leave
 * it out. Returns a function that stops it.
 */
export function watchPointerFocus(page: Document): () => void {
  const root = page.documentElement;
  const press = () => {
    root.dataset["pointer"] = "";
  };
  const travel = ({ key }: KeyboardEvent) => {
    if (travelKeys.has(key)) delete root.dataset["pointer"];
  };
  press();
  page.addEventListener("pointerdown", press, true);
  page.addEventListener("keydown", travel, true);
  return () => {
    page.removeEventListener("pointerdown", press, true);
    page.removeEventListener("keydown", travel, true);
    delete root.dataset["pointer"];
  };
}

const travelKeys = new Set([
  "Tab",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);
