import behindStyles from "./behind-cat.css?inline";
import { BehindCat } from "./behind-cat.tsx";
import besideStyles from "./beside-cat.css?inline";
import { BesideCat } from "./beside-cat.tsx";
import downstairsStyles from "./downstairs-cat.css?inline";
import { DownstairsCat } from "./downstairs-cat.tsx";
import frontStyles from "./front-cat.css?inline";
import { FrontCat } from "./front-cat.tsx";
import hereStyles from "./here-cat.css?inline";
import { HereCat } from "./here-cat.tsx";
import insideStyles from "./inside-cat.css?inline";
import { InsideCat } from "./inside-cat.tsx";
import leftStyles from "./left-cat.css?inline";
import { LeftCat } from "./left-cat.tsx";
import oppositeStyles from "./opposite-street.css?inline";
import { OppositeStreet } from "./opposite-street.tsx";
import outsideStyles from "./outside-cat.css?inline";
import { OutsideCat } from "./outside-cat.tsx";
import rightStyles from "./right-cat.css?inline";
import { RightCat } from "./right-cat.tsx";
import thereStyles from "./there-cat.css?inline";
import { ThereCat } from "./there-cat.tsx";
import upstairsStyles from "./upstairs-cat.css?inline";
import { UpstairsCat } from "./upstairs-cat.tsx";
import frameStyles from "./moving-picture.css?inline";
import type { SetPictures } from "./moving-pictures.ts";
import placeStyles from "./places.css?inline";

/** The same cat and the same box in each drawing. Left and right are those of the Learner. */
export const whereThingsAre: SetPictures = {
  drawings: {
    "word-here": HereCat,
    "word-over-there": ThereCat,
    "word-left-side": LeftCat,
    "word-right-side": RightCat,
    "word-in-front": FrontCat,
    "word-behind": BehindCat,
    "word-next-to": BesideCat,
    "word-opposite": OppositeStreet,
    "word-inside": InsideCat,
    "word-outside": OutsideCat,
    "word-upstairs": UpstairsCat,
    "word-downstairs": DownstairsCat,
  },
  styles: [
    frameStyles,
    placeStyles,
    hereStyles,
    thereStyles,
    leftStyles,
    rightStyles,
    frontStyles,
    behindStyles,
    besideStyles,
    oppositeStyles,
    insideStyles,
    outsideStyles,
    upstairsStyles,
    downstairsStyles,
  ].join(""),
};
