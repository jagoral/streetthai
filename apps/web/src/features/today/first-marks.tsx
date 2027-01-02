import { ScriptOnce } from "@tanstack/react-router";
import { areaKey } from "../../lib/area.ts";
import { groundClassNames } from "../daily-talk/talk-classes.ts";
import { firstFiles } from "./first-files.ts";
import { knownScenes, scenes, sceneToShow, type FirstScene } from "./first-scene.ts";
import { heights } from "./today-heights.ts";

/**
 * The HTML of *Today* is the page of somebody who has started and has learned nothing yet. Beside the landing page neither runs. For everybody else the script in front of it hides it, and the one
 * behind it puts their own scene there, both before the first paint.
 */
export function SceneMark() {
  return import.meta.env.SSR && <ScriptOnce>{sceneScript}</ScriptOnce>;
}

export function SceneShown() {
  return import.meta.env.SSR && <ScriptOnce>{shownScript}</ScriptOnce>;
}

/** What `showScene` needs. Its text stands in the HTML, where it can reach nothing else. */
interface PartsOfPage {
  readonly files: typeof firstFiles;
  readonly heights: typeof heights;
  readonly grounds: typeof groundClassNames;
  readonly from: Pick<FirstScene, "height" | "ground" | "files">;
}

function showScene(
  scene: FirstScene | undefined,
  { files, heights: high, grounds, from }: PartsOfPage,
): void {
  const ask = async (name: string) => {
    const response = await fetch(files[name] ?? "", { priority: "high" });
    const [, symbol] = /<symbol id="picture" (.*)<\/symbol>/s.exec(await response.text()) ?? [];
    return `<svg ${symbol ?? ">"}</svg>`;
  };
  const asked = Promise.all((scene ?? from).files.map(ask));
  asked.catch(() => undefined);
  if (scene === undefined) return;
  const slots = [
    "today",
    "today-frame",
    "first-camera",
    "first-picture",
    "today-start",
    "today-start-words",
  ];
  const [page, frame, camera, drawing, button, words] = slots.map((slot) =>
    document.querySelector<HTMLElement>(`[data-slot="${slot}"]`),
  );
  if (!page || !frame || !camera || !drawing || !button || !words) return;
  const isWall = scene.files[0]?.startsWith("gecko/") === true;
  page.dataset["state"] = "loading";
  page.dataset["ground"] = scene.ground;
  page.dataset["waits"] = scene.waits;
  page.ariaBusy = "true";
  page.className = page.className.replace(grounds[from.ground], grounds[scene.ground]);
  frame.className = frame.className.replace(high[from.height], high[scene.height]);
  camera.style.aspectRatio = String(scene.camera.ratio);
  camera.style.scale = scene.camera.scale;
  camera.style.translate = scene.camera.translate;
  drawing.setAttribute("viewBox", isWall ? "0 0 342 262" : "0 0 164 112");
  if (scene.isEvening) drawing.dataset["streetLight"] = "evening";
  if (scene.files.join() !== from.files.join()) {
    drawing.innerHTML = scene.files
      .map((name) => `<use href="${files[name]}#picture"></use>`)
      .join("");
    asked.then(
      (parts) => {
        drawing.innerHTML = parts.join("");
      },
      () => undefined,
    );
  }
  button.ariaDisabled = "true";
  words.textContent = scene.button;
}

const partsOfPage: PartsOfPage = {
  files: firstFiles,
  heights,
  grounds: groundClassNames,
  from: scenes.newHere,
};

/** Whether the HTML of `/` shows the landing page and not *Today*. `LandingMarks` runs first and knows it. */
const isLanding = `("landing"in document.documentElement.dataset)`;

/** Leaves the scene at the document, for the script behind the page and for the one that asks for its code. */
export const sceneScript = `if(!${isLanding})try{document.scene=(${sceneToShow})(function(k){return localStorage.getItem((localStorage.getItem(${JSON.stringify(areaKey)})||"")+k)},new Date(),${JSON.stringify(knownScenes)},!navigator.onLine);if(document.scene)document.documentElement.dataset.today=""}catch(e){}`;

export const shownScript = `if(!${isLanding})try{(${showScene})(document.scene,${JSON.stringify(partsOfPage)})}catch(e){}delete document.documentElement.dataset.today`;
