import type { StreetContent } from "../street-content.ts";
import type { Faces } from "./faces.ts";
import type { Scenery } from "./scenery.ts";
import type { Springs } from "./springs.ts";
import type { Tea } from "./tea.ts";
import type { Visitor } from "./visitor.ts";
import type { Voice } from "./voice.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface Studio extends Scenery {
  readonly page: HTMLElement;
  readonly stage: HTMLElement;
  readonly world: SVGElement;
  readonly street: StreetContent;
  readonly isStill: boolean;
  readonly wardrobe: Wardrobe;
  readonly springs: Springs;
  readonly tea: Tea;
  readonly faces: Faces;
  readonly voice: Voice;
  readonly visitor: Visitor;
}
