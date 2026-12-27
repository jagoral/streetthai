import cheapBoxStyles from "./cheap-box.css?inline";
import { CheapBox } from "./cheap-box.tsx";
import differentCatsStyles from "./different-cats.css?inline";
import { DifferentCats } from "./different-cats.tsx";
import expensiveBoxStyles from "./expensive-box.css?inline";
import { ExpensiveBox } from "./expensive-box.tsx";
import farCatStyles from "./far-cat.css?inline";
import { FarCat } from "./far-cat.tsx";
import nearCatStyles from "./near-cat.css?inline";
import { NearCat } from "./near-cat.tsx";
import noisyDrumStyles from "./noisy-drum.css?inline";
import { NoisyDrum } from "./noisy-drum.tsx";
import quietDrumStyles from "./quiet-drum.css?inline";
import { QuietDrum } from "./quiet-drum.tsx";
import sameCatsStyles from "./same-cats.css?inline";
import { SameCats } from "./same-cats.tsx";
import strongCatStyles from "./strong-cat.css?inline";
import { StrongCat } from "./strong-cat.tsx";
import weakCatStyles from "./weak-cat.css?inline";
import { WeakCat } from "./weak-cat.tsx";
import frameStyles from "./moving-picture.css?inline";
import type { SetPictures } from "./moving-pictures.ts";
import placeStyles from "./places.css?inline";

/** Five pairs of opposites. The two words of a pair share one scene, and only what they mean changes in it. */
export const nearCheapQuietStrong: SetPictures = {
  drawings: {
    "word-is-near": NearCat,
    "word-is-far": FarCat,
    "word-is-cheap": CheapBox,
    "word-is-expensive": ExpensiveBox,
    "word-is-quiet": QuietDrum,
    "word-is-noisy": NoisyDrum,
    "word-is-the-same": SameCats,
    "word-is-different": DifferentCats,
    "word-is-strong": StrongCat,
    "word-is-weak": WeakCat,
  },
  styles: [
    frameStyles,
    placeStyles,
    nearCatStyles,
    farCatStyles,
    cheapBoxStyles,
    expensiveBoxStyles,
    quietDrumStyles,
    noisyDrumStyles,
    sameCatsStyles,
    differentCatsStyles,
    strongCatStyles,
    weakCatStyles,
  ].join(""),
};
