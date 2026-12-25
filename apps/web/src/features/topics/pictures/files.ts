/** Written by tools/topic-art/export.py: the file of each Topic that has a picture. */
import gettingAround from "./getting-around.svg?url&no-inline";
import greetings from "./greetings.svg?url&no-inline";
import shopping from "./shopping.svg?url&no-inline";

export const pictureFiles: Readonly<Record<string, string>> = {
  "getting-around": gettingAround,
  greetings,
  shopping,
};
