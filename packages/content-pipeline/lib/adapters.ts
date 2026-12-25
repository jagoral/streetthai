import type { Voice } from "@streetthai/content";

export interface Speech {
  readonly mp3: Uint8Array;
  readonly credits: number | null;
}

/** Speaks one whole sentence. A new `seed` asks for a new take. */
export type Speak = (thai: string, voice: Voice, seed: number) => Promise<Speech>;

export interface MasteredClip {
  readonly mp3: Uint8Array;
  readonly lufs: number;
  readonly durationMs: number;
}

/** Trims silence, sets loudness and tags a clip as AI voice. */
export type Master = (mp3: Uint8Array) => Promise<MasteredClip>;

/** Gives the part of a clip that starts at `seconds`. */
export type CutFrom = (mp3: Uint8Array, seconds: number) => Promise<Uint8Array>;

export type Transcribe = (mp3: Uint8Array) => Promise<string>;

/** One character of a line and the seconds of the clip in which it is said. */
export interface AlignedCharacter {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export type Alignment = readonly AlignedCharacter[];

/** Finds when a finished clip says each character of its Thai. */
export type Align = (thai: string, mp3: Uint8Array) => Promise<Alignment>;

/** Saves one draft file; paths are relative to the pack's draft folder. */
export type SaveDraft = (path: string, content: string | Uint8Array) => Promise<void>;

export interface RecordingAdapters {
  readonly speak: Speak;
  readonly master: Master;
  readonly transcribe: Transcribe;
  /** Finds the word in the sentence it is said in. */
  readonly align: Align;
  readonly cutFrom: CutFrom;
  readonly save: SaveDraft;
}

/** One take of a line. What could not be measured, as on a silent take, is null. */
export interface ClipAttempt {
  readonly seed: number;
  readonly thai: string;
  readonly transcript: string | null;
  readonly lufs: number | null;
  readonly durationMs: number | null;
  readonly credits: number | null;
  readonly problems: readonly string[];
  /** Whether the clip is the end of a longer sentence, which was the one listened to. */
  readonly isFromSentence?: boolean;
}
