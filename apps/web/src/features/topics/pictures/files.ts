/** Written by tools/topic-art/export.py: the file of each Topic and Word Set that has a picture. */
import aboutMe from "./about-me.svg?url&no-inline";
import coffee from "./coffee.svg?url&no-inline";
import colours from "./colours.svg?url&no-inline";
import coloursClothes from "./colours-clothes.svg?url&no-inline";
import countries from "./countries.svg?url&no-inline";
import days from "./days.svg?url&no-inline";
import errands from "./errands.svg?url&no-inline";
import family from "./family.svg?url&no-inline";
import firstDays from "./first-days.svg?url&no-inline";
import foods from "./foods.svg?url&no-inline";
import freeTime from "./free-time.svg?url&no-inline";
import fruit from "./fruit.svg?url&no-inline";
import fruits from "./fruits.svg?url&no-inline";
import gettingAround from "./getting-around.svg?url&no-inline";
import greetings from "./greetings.svg?url&no-inline";
import health from "./health.svg?url&no-inline";
import home from "./home.svg?url&no-inline";
import hotel from "./hotel.svg?url&no-inline";
import introducingYourself from "./introducing-yourself.svg?url&no-inline";
import muayThai from "./muay-thai.svg?url&no-inline";
import numbers from "./numbers.svg?url&no-inline";
import opinions from "./opinions.svg?url&no-inline";
import outAndAbout from "./out-and-about.svg?url&no-inline";
import plans from "./plans.svg?url&no-inline";
import reactions from "./reactions.svg?url&no-inline";
import sea from "./sea.svg?url&no-inline";
import shopping from "./shopping.svg?url&no-inline";
import specialDays from "./special-days.svg?url&no-inline";
import streetFood from "./street-food.svg?url&no-inline";
import times from "./times.svg?url&no-inline";
import transport from "./transport.svg?url&no-inline";
import visiting from "./visiting.svg?url&no-inline";

export const pictureFiles: Readonly<Record<string, string>> = {
  "about-me": aboutMe,
  coffee,
  colours,
  "colours-clothes": coloursClothes,
  countries,
  days,
  errands,
  family,
  "first-days": firstDays,
  foods,
  "free-time": freeTime,
  fruit,
  fruits,
  "getting-around": gettingAround,
  greetings,
  health,
  home,
  hotel,
  "introducing-yourself": introducingYourself,
  "muay-thai": muayThai,
  numbers,
  opinions,
  "out-and-about": outAndAbout,
  plans,
  reactions,
  sea,
  shopping,
  "special-days": specialDays,
  "street-food": streetFood,
  times,
  transport,
  visiting,
};
