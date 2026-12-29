import type { AudioPlayer } from "../../../audio/audio-player.ts";
import type { StreetContent } from "./street-content.ts";

export interface StreetFilm {
  say(button: HTMLElement): void;
  goTo(place: "far" | "near"): void;
  turnSound(isOn: boolean): void;
  follow(choice: StreetChoice): void;
  end(): void;
}

export interface StreetChoice {
  readonly isOther: boolean;
  readonly answer: StreetAnswer;
}

export type StreetAnswer = "eaten" | "hungry";

export interface StreetFilmOptions {
  readonly page: HTMLElement;
  readonly street: StreetContent;
  readonly choice: StreetChoice;
  readonly audio: AudioPlayer;
  readonly isStill: boolean;
  onSound(isOn: boolean): void;
  onTrouble(hasTrouble: boolean): void;
}

export type LoadStreetFilm = () => Promise<(options: StreetFilmOptions) => StreetFilm>;

export const loadStreetFilm: LoadStreetFilm = async () =>
  (await import("./film/start-film.ts")).startFilm;
