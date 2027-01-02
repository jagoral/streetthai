/** The Thai that "Show" holds out, without the marks that only say where a row may break. */
export function thaiHeldOut(): string {
  const shown = document.querySelector('[role="dialog"]')?.textContent ?? "";
  return shown.replaceAll(/\p{Cf}/gu, "");
}
