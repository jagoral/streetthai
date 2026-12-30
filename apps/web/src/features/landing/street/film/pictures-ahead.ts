import { pictureFiles } from "../../../topics/pictures/files.ts";
import type { StreetTopic } from "../street-content.ts";

export type LoadFile = (file: string) => Promise<unknown>;

/**
 * Loads the picture of each light before somebody chooses it. The browser keeps them, for the list too. One
 * that did not come is asked for again the next time.
 */
export function createPicturesAhead(load: LoadFile): (topics: readonly Topic[]) => void {
  const asked = new Set<string>();
  return (topics) => {
    for (const { id } of topics) {
      const file = pictureFiles[id];
      if (file === undefined || asked.has(file)) continue;
      asked.add(file);
      load(file).catch(() => asked.delete(file));
    }
  };
}

type Topic = Pick<StreetTopic, "id">;
