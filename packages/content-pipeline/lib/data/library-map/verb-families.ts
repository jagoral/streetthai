/** Families follow the Thai verb. `soundSpelling` is set only where the repo already spells it. */
export const verbFamilies = {
  eat: { soundSpelling: "gin", note: 'Also "drink" in everyday speech.' },
  go: { soundSpelling: "bpai" },
  want: { note: "Want to do something. Wanting a thing uses another verb." },
  like: {},
  have: { soundSpelling: "mii", note: 'Also "there is".' },
  do: { soundSpelling: "tam", note: 'Also part of "lose something".' },
  speak: { soundSpelling: "pûut" },
  can: { soundSpelling: "dâai", note: "Comes after the main verb." },
  take: { soundSpelling: "ao", note: 'Order or buy: "I\'ll have", "I\'ll take".' },
  pay: { soundSpelling: "jàai" },
  "put-in": { soundSpelling: "sài", note: "Put in or add to food." },
  "ask-for": { soundSpelling: "kɔ̌ɔ", note: 'Polite requests: "please", "may I have".' },
  "be-at": { soundSpelling: "yùu", note: "Be in a place, live, stay." },
  come: { soundSpelling: "maa", note: 'Also "come from".' },
  look: { soundSpelling: "duu", note: "Look, watch, have a look." },
} as const;
