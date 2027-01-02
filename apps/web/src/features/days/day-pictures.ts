import dishColours from "../food/pictures/colours.css?raw";
import { dishPictureFiles } from "../food/pictures/files.ts";
import { streetPictureFiles } from "../street-pictures/pictures/files.ts";
import streetColours from "../street-pictures/pictures/themes.css?raw";

/** The style sheet that the files of `loadDayPicture` take their colours from. */
export const dayPictureColours = `${streetColours}${dishColours}`;

/** The text of the file of a picture of the diary, or `undefined` when there is none with this name. */
export async function loadDayPicture(name: string): Promise<string | undefined> {
  const file = files.get(name);
  if (file === undefined) return undefined;
  const response = await fetch(file);
  return response.ok ? response.text() : undefined;
}

const formatsInCopy: ReadonlySet<string> = new Set(["small-72", "food-72", "tile"]);

const files: ReadonlyMap<string, string> = new Map([
  ...Object.entries(streetPictureFiles).flatMap(([name, formats]) => {
    const file = Object.entries(formats).find(([format]) => formatsInCopy.has(format))?.[1];
    return file === undefined ? [] : [[name, file] as const];
  }),
  ...Object.entries(dishPictureFiles).map(([slug, file]) => [`dish/${slug}`, file] as const),
]);
