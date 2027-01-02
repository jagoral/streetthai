import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { mergeThemes } from "./both-themes.ts";
import { faultsOf } from "./check.ts";
import {
  allDrawings,
  formats,
  geckoDrawings,
  geckoPlaces,
  streetDrawings,
  streetThingDrawings,
  wallThingDrawings,
  type Drawing,
  type Size,
} from "./drawings.ts";

/** The folder of the app that holds nothing but what this script writes. */
export const appDirectory = join(
  import.meta.dirname,
  "../../apps/web/src/features/street-pictures/pictures",
);

/** Every file of that folder by its name: one for each drawing, their list, and the switch of the themes. */
export async function appFiles(drawings: readonly Drawing[]): Promise<ReadonlyMap<string, string>> {
  const drawn = drawings.map(
    ({ file, draw }) => [`${file}.svg`, mergeThemes(draw("light"), draw("dark"))] as const,
  );
  return new Map([...drawn, ["files.ts", await listOfFiles()], ["themes.css", themes]]);
}

const themes = `/* Written by tools/street-art/export.ts. */
:root,
.light {
  --street-day: initial;
  --street-night: ;
}

.dark,
[data-street-light="evening"] {
  --street-day: ;
  --street-night: initial;
}
`;

async function listOfFiles(): Promise<string> {
  const files = (await allDrawings()).map(({ file }) => file).toSorted();
  return `/** Written by tools/street-art/export.ts: the file of every picture, of the gecko and of each thing that the story puts there, and their sizes. */
${files.map((file) => `import ${inCamelCase(file)} from "./${file}.svg?url&no-inline";`).join("\n")}

export const streetPictureFiles = ${filesByName(await streetDrawings())};

export const streetPictureSizes = ${sizesByName(formats)};

export const streetThingFiles = ${filesByName(streetThingDrawings())};

export const geckoFiles = ${filesByName(geckoDrawings())};

export const geckoSizes = ${sizesByName(geckoPlaces)};

export const wallThingFiles = {
${wallThingDrawings()
  .map(({ name, file }) => `  ${quoted(name)}: ${inCamelCase(file)},`)
  .join("\n")}
} as const;
`;
}

function filesByName(drawings: readonly Drawing[]): string {
  const byName = Map.groupBy(drawings, ({ name }) => name);
  return asConst(
    [...byName].map(([name, its]) => [
      name,
      its.map(({ kind, file }) => [kind, inCamelCase(file)] as const),
    ]),
  );
}

function sizesByName(sizes: Readonly<Record<string, Size>>): string {
  return asConst(
    Object.entries(sizes).map(([name, { width, height }]) => [
      name,
      [
        ["width", `${width}`],
        ["height", `${height}`],
      ],
    ]),
  );
}

type Row = readonly [name: string, values: readonly (readonly [key: string, value: string])[]];

function asConst(rows: readonly Row[]): string {
  const lines = rows.flatMap(([name, values]) => [
    `  ${quoted(name)}: {`,
    ...values.map(([key, value]) => `    ${quoted(key)}: ${value},`),
    "  },",
  ]);
  return `{\n${lines.join("\n")}\n} as const`;
}

function quoted(key: string): string {
  return /^[a-z]+$/.test(key) ? key : `"${key}"`;
}

function inCamelCase(file: string): string {
  return file.replace(/-(.)/g, (_, next: string) => next.toUpperCase());
}

if (import.meta.main) {
  const drawings = await allDrawings();
  const faults = drawings.flatMap(faultsOf);
  if (faults.length > 0) {
    console.error(`${faults.join("\n")}\nNothing was written.`);
    process.exit(1);
  }
  const files = await appFiles(drawings);
  mkdirSync(appDirectory, { recursive: true });
  for (const name of readdirSync(appDirectory)) {
    if (!files.has(name)) rmSync(join(appDirectory, name));
  }
  for (const [name, content] of files) writeFileSync(join(appDirectory, name), content);
  console.log(`${files.size} files in ${appDirectory}`);
}
