import type { Voice } from "@streetthai/content";
import type { AudioPlayer } from "../../../audio/audio-player.ts";
import type { StreetContent, TopicSamples } from "./street-content.ts";

export interface StreetFilm {
  say(button: HTMLElement): void;
  /** Says the phrase of the chosen Topic, unless somebody turned the sound off. */
  sayTopic(): void;
  goTo(place: "far" | "near"): void;
  turnSound(isOn: boolean): void;
  follow(choice: StreetChoice): void;
  end(): void;
}

export interface StreetChoice {
  /** The voice of the visitor's own lines, once they chose one with a tap on the polite word. */
  readonly voice: Voice | undefined;
  readonly answer: StreetAnswer;
  /** The place of the Topic whose light shines. */
  readonly topicAt: number;
}

export type StreetAnswer = "eaten" | "hungry";

export interface StreetFilmOptions {
  readonly page: HTMLElement;
  readonly street: StreetContent;
  readonly samples: TopicSamples;
  readonly choice: StreetChoice;
  readonly audio: AudioPlayer;
  readonly isStill: boolean;
  readonly isSoundOn: boolean | undefined;
  onSound(isOn: boolean): void;
  onTrouble(hasTrouble: boolean): void;
  onTopic(at: number): void;
}

export type LoadStreetFilm = () => Promise<(options: StreetFilmOptions) => StreetFilm>;

export const loadStreetFilm: LoadStreetFilm = async () =>
  (await import("./film/start-film.ts")).startFilm;
