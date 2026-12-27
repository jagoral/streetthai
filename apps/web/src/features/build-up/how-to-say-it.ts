/** A part of a sentence: English, or how a Thai word sounds, which has the font of Sound Spelling. */
export type SentencePart = string | { readonly sound: string };

/**
 * What the last step of a Build-up says about how Thai asks, by the id of the Build-up. Each sentence is true
 * for every free phrase of the first weeks: two readers went through all of them. A change needs both again.
 */
export const howToSayIt: Readonly<Record<string, readonly SentencePart[]>> = {
  "be-at": [
    "After ",
    { sound: "bpai" },
    ", ",
    { sound: "maa jàak" },
    " and ",
    { sound: "yùu" },
    ", ",
    { sound: "nǎi" },
    " asks\u00a0where.",
  ],
  can: [
    "After a verb, ",
    { sound: "dâai" },
    " is “can”, ",
    { sound: "dâai mái" },
    " is “can\u00a0I?”, and ",
    { sound: "mâi dâai" },
    " is\u00a0“cannot”.",
  ],
  eat: [
    { sound: "Rʉ̌ʉ yang" },
    " asks “yet?”. Here yes is ",
    { sound: "gin lɛ́ɛo" },
    ", and no is ",
    { sound: "yang ləəi" },
    ".",
  ],
};
