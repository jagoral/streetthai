import type { ComponentType } from "react";
import { actingStyles, type Acts } from "./hobbies/acting.ts";
import { Cook, cookActs } from "./hobbies/cook.tsx";
import { DoMuayThai, doMuayThaiActs } from "./hobbies/do-muay-thai.tsx";
import { GoOnATrip, goOnATripActs } from "./hobbies/go-on-a-trip.tsx";
import { GoToCafes, goToCafesActs } from "./hobbies/go-to-cafes.tsx";
import { GoToTheGym, goToTheGymActs } from "./hobbies/go-to-the-gym.tsx";
import { GoToTheSea, goToTheSeaActs } from "./hobbies/go-to-the-sea.tsx";
import { Hike, hikeActs } from "./hobbies/hike.tsx";
import { ListenToMusic, listenToMusicActs } from "./hobbies/listen-to-music.tsx";
import { PlayFootball, playFootballActs } from "./hobbies/play-football.tsx";
import { PlayGames, playGamesActs } from "./hobbies/play-games.tsx";
import { Read, readActs } from "./hobbies/read.tsx";
import { Run, runActs } from "./hobbies/run.tsx";
import { Sing, singActs } from "./hobbies/sing.tsx";
import { Swim, swimActs } from "./hobbies/swim.tsx";
import { TakePhotos, takePhotosActs } from "./hobbies/take-photos.tsx";
import { WalkAroundMarkets, walkAroundMarketsActs } from "./hobbies/walk-around-markets.tsx";
import { WatchFilm, watchFilmActs } from "./hobbies/watch-film.tsx";
import { WatchFootball, watchFootballActs } from "./hobbies/watch-football.tsx";
import { WatchMuayThai, watchMuayThaiActs } from "./hobbies/watch-muay-thai.tsx";
import { WatchSeries, watchSeriesActs } from "./hobbies/watch-series.tsx";
import { Yoga, yogaActs } from "./hobbies/yoga.tsx";
import frameStyles from "./moving-picture.css?inline";
import type { SetPictures } from "./moving-pictures.ts";

const pictures: Readonly<Record<string, readonly [drawing: ComponentType, acts: Acts]>> = {
  "word-go-to-the-sea": [GoToTheSea, goToTheSeaActs],
  "word-travel": [GoOnATrip, goOnATripActs],
  "word-go-to-cafes": [GoToCafes, goToCafesActs],
  "word-walk-around-markets": [WalkAroundMarkets, walkAroundMarketsActs],
  "word-listening-to-music": [ListenToMusic, listenToMusicActs],
  "word-watching-films": [WatchFilm, watchFilmActs],
  "word-watch-series": [WatchSeries, watchSeriesActs],
  "word-sing": [Sing, singActs],
  "word-football": [PlayFootball, playFootballActs],
  "word-watch-football": [WatchFootball, watchFootballActs],
  "word-do-muay-thai": [DoMuayThai, doMuayThaiActs],
  "word-watch-muay-thai": [WatchMuayThai, watchMuayThaiActs],
  "word-go-to-the-gym": [GoToTheGym, goToTheGymActs],
  "word-run": [Run, runActs],
  "word-swim": [Swim, swimActs],
  "word-yoga": [Yoga, yogaActs],
  "word-hike": [Hike, hikeActs],
  "word-play-games": [PlayGames, playGamesActs],
  "word-cooking": [Cook, cookActs],
  "word-reading": [Read, readActs],
  "word-taking-photos": [TakePhotos, takePhotosActs],
};

/** Animals do what a Learner likes to do. Each picture has one joke of its own, which its second step tells. */
export const hobbies: SetPictures = {
  drawings: Object.fromEntries(
    Object.entries(pictures).map(([word, [drawing]]) => [word, drawing]),
  ),
  styles:
    frameStyles +
    Object.entries(pictures)
      .map(([word, [, acts]]) => actingStyles(word, acts))
      .join(""),
};
