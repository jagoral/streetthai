import { phoneChange, type ScreenChange } from "../../lib/screen-change.ts";

/**
 * The `viewTransition` between *Today* and a talk: the picture grows to its new place, and the bar and the buttons go
 * down. On the way back everything moves the other way.
 */
export const talkChange: ScreenChange = {
  types: (navigation) => (phoneChange.types(navigation) === false ? false : ["talk"]),
};
