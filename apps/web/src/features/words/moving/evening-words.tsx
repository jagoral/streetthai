import type { ComponentType } from "react";
import { actingStyles, type Acts } from "./hobbies/acting.ts";
import frameStyles from "./moving-picture.css?inline";
import type { SetPictures } from "./moving-pictures.ts";
import { Delicious, deliciousActs } from "./talk/delicious.tsx";
import { Full, fullActs } from "./talk/full.tsx";
import { Gift, giftActs } from "./talk/gift.tsx";
import { Happy, happyActs } from "./talk/happy.tsx";
import { Hello, helloActs } from "./talk/hello.tsx";
import { Home, homeActs } from "./talk/home.tsx";
import { Hot, hotActs } from "./talk/hot.tsx";
import { Hungry, hungryActs } from "./talk/hungry.tsx";
import { Like, likeActs } from "./talk/like.tsx";
import { Rain, rainActs } from "./talk/rain.tsx";
import { Spicy, spicyActs } from "./talk/spicy.tsx";
import { Tired, tiredActs } from "./talk/tired.tsx";

const pictures: Readonly<Record<string, readonly [drawing: ComponentType, acts: Acts]>> = {
  hello: [Hello, helloActs],
  "word-hungry": [Hungry, hungryActs],
  "word-full": [Full, fullActs],
  "word-tasty": [Delicious, deliciousActs],
  "word-spicy": [Spicy, spicyActs],
  "word-do-like": [Like, likeActs],
  "word-tired": [Tired, tiredActs],
  "word-rain": [Rain, rainActs],
  "word-hot-weather": [Hot, hotActs],
  "word-happy": [Happy, happyActs],
  "as-a-gift": [Gift, giftActs],
  home: [Home, homeActs],
};

/** The words that the daily talks say most often and that stand in no Word Set with pictures. */
export const eveningWords: SetPictures = {
  drawings: Object.fromEntries(
    Object.entries(pictures).map(([word, [drawing]]) => [word, drawing]),
  ),
  styles:
    frameStyles +
    Object.entries(pictures)
      .map(([word, [, acts]]) => actingStyles(word, acts))
      .join(""),
};
