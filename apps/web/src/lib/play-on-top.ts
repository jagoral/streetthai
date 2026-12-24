import { prefersReducedMotion } from "./reduced-motion.ts";

/**
 * Plays the act of a round button over the screen that its tap opens. A copy of the button stands
 * outside the screens, so it goes on moving while they change, and leaves when its act is over. A new
 * tap starts the act again. The motion is in the CSS of `[data-act]`. None plays with reduced motion.
 */
export function playOnTop(button: HTMLElement): void {
  document.querySelector("body > [data-act]")?.remove();
  if (prefersReducedMotion()) return;
  const copy = button.cloneNode(true);
  if (!(copy instanceof HTMLElement)) return;
  const { left, top, width, height } = button.getBoundingClientRect();
  copy.dataset["act"] = "";
  copy.ariaHidden = "true";
  copy.style.left = `${left + (width - button.offsetWidth) / 2}px`;
  copy.style.top = `${top + (height - button.offsetHeight) / 2}px`;
  document.body.append(copy);
  const acts = copy.getAnimations({ subtree: true }).map(({ finished }) => finished);
  void Promise.allSettled(acts).then(() => copy.remove());
}
