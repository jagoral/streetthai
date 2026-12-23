/**
 * False while an element or its ancestor is `display: none`, so a hidden nav never starts motion.
 */
export function isRendered(element: Element | null): boolean {
  return element !== null && element.getClientRects().length > 0;
}
