/** Where each hyphen of a line stands: `in the middle` between its two syllables, or how far from there, in em. */
export function hyphensIn(line: Element | null): readonly string[] {
  return [...(line?.querySelectorAll<HTMLElement>(".tone-hyphen") ?? [])].map((hyphen) => {
    const text = hyphen.parentElement;
    const next = text?.closest("[data-tone]")?.nextElementSibling;
    if (!text?.firstChild || !next) return "joins no two syllables";
    const em = Number.parseFloat(getComputedStyle(text).fontSize);
    const sign = getComputedStyle(hyphen, "::after");
    const { left, width, bottom } = hyphen.getBoundingClientRect();
    const middle = bottom - Number.parseFloat(sign.bottom) - Number.parseFloat(sign.height) / 2;
    const up = (footOf(text) - middle) / em - halfSmallLetter;
    const space = (lettersOf(text.firstChild).right + next.getBoundingClientRect().left) / 2;
    const aside = (left + width / 2 - space) / em;
    return Math.abs(up) < 0.02 && Math.abs(aside) < 0.03
      ? "in the middle"
      : `${up.toFixed(2)} up, ${aside.toFixed(2)} aside`;
  });
}

/** Half as high as a small letter, in em. */
const halfSmallLetter = 0.27;

/** Where the letters stand, measured with an empty box in their row. */
function footOf(text: Element): number {
  const probe = document.createElement("span");
  probe.style.display = "inline-block";
  text.append(probe);
  const { bottom } = probe.getBoundingClientRect();
  probe.remove();
  return bottom;
}

function lettersOf(node: Node): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect();
}
