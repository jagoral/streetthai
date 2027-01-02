import { view, type PlaceView } from "../daily-talk/place-view.ts";

const wholeFrame = 844;

/** Ploy's desk, for a talk with her. */
export const deskView: PlaceView = view(1.35, 0.66, 0.36, wholeFrame);

/** Her bananas, for what came of it. */
export const bananaView: PlaceView = view(1.9, 0.62, 0.9, wholeFrame);

/** The gecko in the middle, also in the tall picture of a laptop. It fills its frame on every phone. */
export const wallView: PlaceView = view(1.12, 0.34, 0.46, wholeFrame);
