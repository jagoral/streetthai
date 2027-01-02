import type { Voice } from "@streetthai/content";

/** The voice of the one who talks with the Learner. */
export function otherVoice(voice: Voice): Voice {
  return voice === "male" ? "female" : "male";
}
