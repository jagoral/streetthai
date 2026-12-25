/** Written by tools/topic-art/export.py: the file of each Topic that has a picture. */
import coloursClothes from "./colours-clothes.svg?url&no-inline";
import errands from "./errands.svg?url&no-inline";
import firstDays from "./first-days.svg?url&no-inline";
import freeTime from "./free-time.svg?url&no-inline";
import fruit from "./fruit.svg?url&no-inline";
import gettingAround from "./getting-around.svg?url&no-inline";
import greetings from "./greetings.svg?url&no-inline";
import health from "./health.svg?url&no-inline";
import home from "./home.svg?url&no-inline";
import hotel from "./hotel.svg?url&no-inline";
import introducingYourself from "./introducing-yourself.svg?url&no-inline";
import muayThai from "./muay-thai.svg?url&no-inline";
import opinions from "./opinions.svg?url&no-inline";
import outAndAbout from "./out-and-about.svg?url&no-inline";
import plans from "./plans.svg?url&no-inline";
import reactions from "./reactions.svg?url&no-inline";
import sea from "./sea.svg?url&no-inline";
import shopping from "./shopping.svg?url&no-inline";
import streetFood from "./street-food.svg?url&no-inline";
import transport from "./transport.svg?url&no-inline";
import visiting from "./visiting.svg?url&no-inline";

export const pictureFiles: Readonly<Record<string, string>> = {
  "colours-clothes": coloursClothes,
  errands,
  "first-days": firstDays,
  "free-time": freeTime,
  fruit,
  "getting-around": gettingAround,
  greetings,
  health,
  home,
  hotel,
  "introducing-yourself": introducingYourself,
  "muay-thai": muayThai,
  opinions,
  "out-and-about": outAndAbout,
  plans,
  reactions,
  sea,
  shopping,
  "street-food": streetFood,
  transport,
  visiting,
};
