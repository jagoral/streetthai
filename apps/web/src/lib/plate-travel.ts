/**
 * The plate that a screen change carries along. The plate of the dish that was tapped flies to its place on
 * the page of the dish, the tablecloth unfolds under it, and Back brings both home. Both places name the dish
 * in `data-plate` and `data-cloth`.
 */

/**
 * Names the plate and the cloth that leave, before the old screen is captured.
 * @returns whether a plate travels.
 */
export function leaveWithPlate(from: string, to: string): boolean {
  const dish = dishOf(to) ?? dishOf(from);
  if (dish === undefined || (from !== foodPath && to !== foodPath)) return false;
  carried = nameParts(dish) ? dish : undefined;
  return carried !== undefined;
}

/** Names the parts that arrive. Call it when the new screen is in the page and before it is captured. */
export function landWithPlate(): void {
  if (carried === undefined) return;
  const dish = carried;
  settlePlate();
  nameParts(dish);
}

/** Forgets the last plate. Call it before every screen change. */
export function settlePlate(): void {
  carried = undefined;
  for (const part of document.querySelectorAll<HTMLElement>(
    "[data-plate], [data-cloth], [data-dish]",
  )) {
    part.style.removeProperty("view-transition-name");
  }
}

const foodPath = "/food";

let carried: string | undefined;

function dishOf(path: string): string | undefined {
  return /^\/food\/([^/]+)$/.exec(path)?.[1];
}

/** Names the parts of a dish that are in sight. */
function nameParts(dish: string): boolean {
  const plate = partInSight(`[data-plate="${dish}"]`);
  if (plate === undefined) return false;
  plate.style.setProperty("view-transition-name", "dish-plate");
  const cloth = partInSight(`[data-cloth="${dish}"]`);
  if (cloth !== undefined) wholeCard(cloth).style.setProperty("view-transition-name", "dish-cloth");
  return true;
}

/** On a phone the card of a dish has its words on the cloth. It travels whole, because the cloth alone would hide them. */
function wholeCard(cloth: HTMLElement): HTMLElement {
  const card = cloth.closest<HTMLElement>("[data-dish]");
  return card !== null && card.offsetHeight <= cloth.offsetHeight ? card : cloth;
}

function partInSight(selector: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(selector)].find((part) => {
    const { top, bottom, height } = part.getBoundingClientRect();
    return height > 0 && bottom > 0 && top < window.innerHeight;
  });
}
