/**
 * When a clip that a tap starts is heard, on a screen whose words first move into place. Phones let sound
 * start only inside a tap. `with-the-words`: the tap starts the clip without sound, and the sound comes on
 * once the words stand still. `in-the-tap`: it sounds at once, while the words still move. The second one
 * is for every screen as soon as one supported iPhone stays silent, or sounds too early, with the first.
 */
export const soundStarts: SoundStart = "with-the-words";

export type SoundStart = "with-the-words" | "in-the-tap";
