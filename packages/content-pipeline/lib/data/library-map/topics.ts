import { greetings } from "./topics/greetings.ts";
import { introducingYourself } from "./topics/introducing-yourself.ts";
import { firstDays } from "./topics/first-days.ts";
import { reactions } from "./topics/reactions.ts";
import { opinions } from "./topics/opinions.ts";
import { aboutMe } from "./topics/about-me.ts";
import { streetFood } from "./topics/street-food.ts";
import { shopping } from "./topics/shopping.ts";
import { fruit } from "./topics/fruit.ts";
import { coloursClothes } from "./topics/colours-clothes.ts";
import { gettingAround } from "./topics/getting-around.ts";
import { outAndAbout } from "./topics/out-and-about.ts";
import { home } from "./topics/home.ts";
import { plans } from "./topics/plans.ts";
import { health } from "./topics/health.ts";
import { muayThai } from "./topics/muay-thai.ts";
import { transport } from "./topics/transport.ts";
import { errands } from "./topics/errands.ts";
import { hotel } from "./topics/hotel.ts";
import { freeTime } from "./topics/free-time.ts";
import { sea } from "./topics/sea.ts";
import { visiting } from "./topics/visiting.ts";
import { specialDays } from "./topics/special-days.ts";
import { weather } from "./topics/weather.ts";
import type { MapTopic } from "./types.ts";

/** The Topics in the order Learners see them (TOM-109 R10). */
export const topics: readonly MapTopic[] = [
  greetings,
  introducingYourself,
  firstDays,
  reactions,
  aboutMe,
  streetFood,
  shopping,
  gettingAround,
  opinions,
  weather,
  freeTime,
  fruit,
  coloursClothes,
  transport,
  hotel,
  outAndAbout,
  home,
  errands,
  plans,
  sea,
  visiting,
  specialDays,
  health,
  muayThai,
];
