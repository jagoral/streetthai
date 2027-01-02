import type { LineId } from "../lines.ts";
import type { Place } from "../people.ts";
import type { Claim, MomentKind } from "../script.ts";

const each = (claim: Claim, ...lines: readonly LineId[]) =>
  Object.fromEntries(lines.map((line) => [line, [claim]] as const));

/** What a line says about the Learner or the weather of this day. Dishes and days need none: each is another answer. */
export const claims: Readonly<Record<LineId, readonly Claim[]>> = {
  ...each("meal: hungry", "there-yet#1", "not-yet-hungry", "core-hungry-already", "core-hungry"),
  ...each("meal: hungry", "core-havent-eaten-yet", "lets-go-eat", "lets-go-eat#1"),
  ...each("meal: eaten", "ive-eaten", "eaten-already", "so-full", "core-already-full"),
  ...each("meal: eaten", "want-to-try-some#2", "delicious", "core-really-is-delicious"),
  ...each("meal: eaten", "thats-enough", "delicious#2", "yes-i-have#1", "so-full#2"),
  "core-not-hungry-yet": ["meal: eaten"],
  "core-delicious-but-spicy": ["meal: eaten", "spice: none"],
  ...each("spice: none", "not-spicy", "less-spicy", "too-spicy"),
  ...each("spice: much", "can-eat-spicy", "can-eat-spicy#2", "word-spicy"),
  ...each("spice: asks", "is-this-one-spicy"),
  ...each("tired: yes", "are-you-tired#1", "im-sleepy", "worn-out", "core-tired-want-to-rest"),
  ...each("tired: no", "are-you-tired#2"),
  ...each("night: good", "slept-well#1"),
  ...each("night: bad", "slept-well#2", "cant-sleep"),
  ...each("tonight: free", "free-tonight#1"),
  ...each("tonight: busy", "core-not-free-today", "core-have-to-work"),
  ...each("weather: rain", "its-raining", "core-raining-again", "its-raining#1", "its-raining#2"),
  ...each("weather: hot", "so-hot-today", "so-hot-today#1", "weather-today#1", "out-for-walk#1"),
  ...each("way: to the market", "where-off-to#2"),
  ...each("way: a walk", "out-for-walk"),
  ...each("way: home", "core-going-back-home", "core-going-back-to-room"),
  ...each("way: to work", "core-going-to-work"),
  ...each("way: to a friend", "core-meet-a-friend", "core-waiting-for-friend"),
  ...each("mood: good", "im-good", "im-happy"),
  ...each("mood: bad", "a-little-sad", "dont-feel-well"),
  ...each("partner: yes", "im-married"),
  ...each("partner: no", "not-married-yet"),
  ...each("stay: a week", "here-a-week"),
  ...each("stay: two years", "how-long-here#1"),
  ...each("stay: days", "how-long-here#2"),
  ...each("dish: asked", "eaten-already#1"),
  ...each("day: asked", "core-where-go-yesterday", "what-did-you-do-yesterday"),
  ...each("day: asked", "where-were-you-today"),
  ...each("day: work", "went-to-work"),
  ...each("day: the sea", "what-did-you-do-yesterday#2"),
  ...each("day: nothing", "what-did-you-do-yesterday#1"),
};

export const kindOfMoment: Readonly<Record<Place, MomentKind>> = {
  desk: "at work",
  "lunch-two": "at a table",
  "lunch-four": "at a table",
  market: "at the stall",
  umbrellas: "on the way",
  "bus-station": "on the way",
  rain: "on the way",
  stall: "at the stall",
  salt: "at the stall",
  closed: "at the stall",
  dinner: "at a table",
  motorbike: "on the way",
  "rain-ride": "on a ride",
  traffic: "on a ride",
  door: "at home",
  boxing: "at home",
  "air-con": "at home",
  saturday: "at a table",
  "ploys-home": "at a table",
};
