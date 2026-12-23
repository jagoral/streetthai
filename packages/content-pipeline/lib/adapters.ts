import type { Voice } from "@streetthai/content";
import type { ItemKind } from "./parse/generated.ts";

export interface Generation {
  readonly text: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

/** Writes one item. `problems` holds what failed in the previous attempt, if any. */
export type WriteItem = (
  kind: ItemKind,
  prompt: string,
  problems: readonly string[],
) => Promise<Generation>;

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

export interface PipelineAdapters {
  readonly write: WriteItem;
  readonly speak: Speak;
  readonly master: Master;
  readonly transcribe: Transcribe;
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
}
