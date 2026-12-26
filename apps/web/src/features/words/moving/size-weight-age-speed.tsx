import bigStyles from "./big-elephant.css?inline";
import { BigElephant } from "./big-elephant.tsx";
import fastStyles from "./fast-dog.css?inline";
import { FastDog } from "./fast-dog.tsx";
import heavyStyles from "./heavy-suitcase.css?inline";
import { HeavySuitcase } from "./heavy-suitcase.tsx";
import longStyles from "./long-dachshund.css?inline";
import { LongDachshund } from "./long-dachshund.tsx";
import frameStyles from "./moving-picture.css?inline";
import type { SetPictures } from "./moving-pictures.ts";
import slowStyles from "./slow-tortoise.css?inline";
import { SlowTortoise } from "./slow-tortoise.tsx";

/** Every drawing stands on the lower edge of its row, on the line 0. One unit is one pixel at full size. */
export const sizeWeightAgeSpeed: SetPictures = {
  drawings: {
    "word-big": BigElephant,
    "word-long-length": LongDachshund,
    "word-heavy": HeavySuitcase,
    "word-fast": FastDog,
    "word-slow": SlowTortoise,
  },
  styles: [frameStyles, bigStyles, longStyles, heavyStyles, fastStyles, slowStyles].join(""),
};
