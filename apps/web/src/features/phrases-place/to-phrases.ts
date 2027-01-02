import type { WayBack } from "../../lib/came-from.tsx";
import { where } from "../three-places/where.ts";
import { phrasesName } from "./phrases-words.ts";

/** The way back from a page of Phrases that nothing else led to. */
export const toPhrases: WayBack = { name: phrasesName, link: { to: where.phrases } };
