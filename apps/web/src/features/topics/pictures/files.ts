/** Written by tools/topic-art/export.py: the file of each Topic that has a picture. */
import firstDays from "./first-days.svg?url&no-inline";
import gettingAround from "./getting-around.svg?url&no-inline";
import greetings from "./greetings.svg?url&no-inline";
import introducingYourself from "./introducing-yourself.svg?url&no-inline";
import shopping from "./shopping.svg?url&no-inline";

export const pictureFiles: Readonly<Record<string, string>> = {
  "first-days": firstDays,
  "getting-around": gettingAround,
  greetings,
  "introducing-yourself": introducingYourself,
  shopping,
};
