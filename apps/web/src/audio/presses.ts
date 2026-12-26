import { stageKeyEvent } from "../stage/stage-keys.ts";
import { isDesktopWindow } from "../stage/stage-window.ts";
import type { ClickSoundsSetting } from "./click-sounds-setting.ts";
import type { ClickSounds } from "./click-sounds.ts";

export interface PressesOptions {
  sounds: ClickSounds;
  setting: ClickSoundsSetting;
}

/**
 * Sounds what the learner does, just before it takes effect, from 1024px:
 *
 * 1. Picking an option, marked `[data-option]`, thumps, by mouse or key. With the value `over-clip` a
 *    clip that plays goes on, so the thump is quieter then.
 * 2. A key that plays, stops or moves the practice on sounds like a soft key: Space on the stage, or a
 *    key that presses a control in `[data-practice]`.
 * 3. Everything else is silent, and so are touch and a held key.
 *
 * Turning the setting on thumps once as a sample. Returns a function that stops it all.
 */
export function watchPresses(page: Window, { sounds, setting }: PressesOptions): () => void {
  const listening = new AbortController();
  const early = { capture: true, signal: listening.signal };
  const isAudible = () => isDesktopWindow() && setting.isOn();
  let isHeld = false;
  let pointerType = "mouse";

  const prepare = () => {
    if (isAudible()) void sounds.prepare();
  };
  const prepareOnce = () => {
    if (!isAudible()) return;
    page.removeEventListener("pointermove", prepareOnce, true);
    prepare();
  };
  page.addEventListener("pointermove", prepareOnce, early);
  page.addEventListener(
    "pointerdown",
    (event) => {
      pointerType = event.pointerType;
      isHeld = false;
      prepare();
    },
    early,
  );
  page.addEventListener(
    "click",
    ({ target, detail }) => {
      const byKey = detail === 0;
      if (!isAudible() || isHeld || (!byKey && pointerType === "touch")) return;
      const sound = target instanceof Element ? clickSound(target, byKey) : undefined;
      if (sound !== undefined) sounds.press(...sound);
    },
    early,
  );
  page.addEventListener(
    "keydown",
    ({ repeat }) => {
      isHeld = repeat;
      prepare();
    },
    early,
  );
  page.addEventListener(
    stageKeyEvent,
    (event) => {
      const sound =
        isAudible() && event instanceof CustomEvent ? stageKeySound(event.detail) : undefined;
      if (sound !== undefined) sounds.press(...sound);
    },
    early,
  );
  page.addEventListener("keyup", () => (isHeld = false), early);
  const stopSample = setting.subscribe(() => {
    if (!isAudible()) return;
    void sounds.prepare().then(() => {
      if (isAudible()) sounds.press("option");
    });
  });
  return () => {
    listening.abort();
    stopSample();
  };
}

type Press = Parameters<ClickSounds["press"]>;

const disabled = ':disabled, [aria-disabled="true"]';

function clickSound(target: Element, byKey: boolean): Press | undefined {
  const option = target.closest("[data-option]");
  if (option !== null) {
    const isLabelText = option.matches("label") && !target.matches("input");
    return isLabelText || option.matches(disabled)
      ? undefined
      : ["option", option.matches('[data-option="over-clip"]')];
  }
  if (!byKey || target.closest(disabled) !== null) return undefined;
  return target.closest("[data-practice]") === null ? undefined : ["key"];
}

function stageKeySound(key: string): Press | undefined {
  if (key === " ") return ["key"];
  const shown = document.querySelector(`[aria-keyshortcuts="${CSS.escape(key)}"]`);
  return shown === null ? undefined : clickSound(shown, true);
}
