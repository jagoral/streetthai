import {
  geckoFiles,
  streetPictureFiles,
  streetThingFiles,
  wallThingFiles,
} from "../street-pictures/pictures/files.ts";

/** The address of every drawing that *Today* can begin with: a street, the gecko, and what the story puts there. */
export const firstFiles: Readonly<Record<string, string>> = Object.fromEntries([
  ...Object.entries(streetPictureFiles).flatMap(([name, files]) =>
    "tile" in files ? [[name, files.tile]] : [],
  ),
  ...Object.entries(streetThingFiles).flatMap(([name, things]) =>
    Object.entries(things).map(([thing, file]) => [`${name}+${thing}`, file]),
  ),
  ...Object.entries(geckoFiles["wall-small"]).map(([mood, file]) => [`gecko/${mood}`, file]),
  ...Object.entries(wallThingFiles).map(([thing, file]) => [`gecko+${thing}`, file]),
]);
