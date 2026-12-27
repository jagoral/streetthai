import buyStyles from "./buy-tortoise.css?inline";
import { BuyTortoise } from "./buy-tortoise.tsx";
import comeStyles from "./come-elephant.css?inline";
import { ComeElephant } from "./come-elephant.tsx";
import drinkStyles from "./drink-elephant.css?inline";
import { DrinkElephant } from "./drink-elephant.tsx";
import eatStyles from "./eat-tortoise.css?inline";
import { EatTortoise } from "./eat-tortoise.tsx";
import goStyles from "./go-cat.css?inline";
import { GoCat } from "./go-cat.tsx";
import sitStyles from "./sit-elephant.css?inline";
import { SitElephant } from "./sit-elephant.tsx";
import sleepStyles from "./sleep-cat.css?inline";
import { SleepCat } from "./sleep-cat.tsx";
import waitStyles from "./wait-tortoise.css?inline";
import { WaitTortoise } from "./wait-tortoise.tsx";
import wakeStyles from "./wake-cat.css?inline";
import { WakeCat } from "./wake-cat.tsx";
import walkStyles from "./walk-ant.css?inline";
import { WalkAnt } from "./walk-ant.tsx";
import workStyles from "./work-cat.css?inline";
import { WorkCat } from "./work-cat.tsx";
import frameStyles from "./moving-picture.css?inline";
import type { SetPictures } from "./moving-pictures.ts";

/** Every drawing stands on the lower edge of its row, on the line 0. One unit is one pixel at full size. */
export const everydayActions: SetPictures = {
  drawings: {
    "word-do-go": GoCat,
    "word-do-come": ComeElephant,
    "word-do-eat": EatTortoise,
    "word-do-drink": DrinkElephant,
    "word-do-buy": BuyTortoise,
    "word-do-sit": SitElephant,
    "word-do-walk": WalkAnt,
    "word-do-sleep": SleepCat,
    "word-do-wake-up": WakeCat,
    "word-do-work": WorkCat,
    "word-do-wait": WaitTortoise,
  },
  styles: [
    frameStyles,
    goStyles,
    comeStyles,
    eatStyles,
    drinkStyles,
    buyStyles,
    sitStyles,
    walkStyles,
    sleepStyles,
    wakeStyles,
    workStyles,
    waitStyles,
  ].join(""),
};
