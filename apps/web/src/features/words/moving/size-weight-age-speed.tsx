import bigStyles from "./big-elephant.css?inline";
import { BigElephant } from "./big-elephant.tsx";
import fastStyles from "./fast-dog.css?inline";
import { FastDog } from "./fast-dog.tsx";
import heavyStyles from "./heavy-suitcase.css?inline";
import { HeavySuitcase } from "./heavy-suitcase.tsx";
import lightStyles from "./light-elephant.css?inline";
import { LightElephant } from "./light-elephant.tsx";
import longStyles from "./long-dachshund.css?inline";
import { LongDachshund } from "./long-dachshund.tsx";
import frameStyles from "./moving-picture.css?inline";
import type { SetPictures } from "./moving-pictures.ts";
import newStyles from "./new-chair.css?inline";
import { NewChair } from "./new-chair.tsx";
import oldStyles from "./old-chair.css?inline";
import { OldChair } from "./old-chair.tsx";
import shortStyles from "./short-pencil.css?inline";
import { ShortPencil } from "./short-pencil.tsx";
import slowStyles from "./slow-tortoise.css?inline";
import { SlowTortoise } from "./slow-tortoise.tsx";
import smallStyles from "./small-elephant.css?inline";
import { SmallElephant } from "./small-elephant.tsx";

/** Every drawing stands on the lower edge of its row, on the line 0. One unit is one pixel at full size. */
export const sizeWeightAgeSpeed: SetPictures = {
  drawings: {
    "word-big": BigElephant,
    "word-small": SmallElephant,
    "word-long-length": LongDachshund,
    "word-short-length": ShortPencil,
    "word-heavy": HeavySuitcase,
    "word-light-weight": LightElephant,
    "word-new": NewChair,
    "word-old-things": OldChair,
    "word-fast": FastDog,
    "word-slow": SlowTortoise,
  },
  styles: [
    frameStyles,
    bigStyles,
    smallStyles,
    longStyles,
    shortStyles,
    heavyStyles,
    lightStyles,
    newStyles,
    oldStyles,
    fastStyles,
    slowStyles,
  ].join(""),
};
