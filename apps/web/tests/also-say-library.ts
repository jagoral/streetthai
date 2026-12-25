import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { topicOf } from "./topic-library.ts";

/**
 * Two simple phrases with a fuller version: one in a Topic that needs the Thailand Pass, one in the same
 * free Topic.
 */
export const alsoSayCatalog = createContentCatalog(
  "internal",
  libraryFrom([
    topicOf({
      id: "greetings",
      access: "free",
      scenes: { meet: ["how-much", "takeaway", "delicious"] },
      fullerVersions: { takeaway: "delicious" },
    }),
    topicOf({ id: "first-days", access: "free", scenes: { pay: ["pay-cash"] } }),
    topicOf({
      id: "shopping",
      access: "pass",
      scenes: { stall: ["split-bill", "pay-by-card"] },
      fullerVersions: { "pay-by-card": "how-much" },
    }),
  ]),
);
