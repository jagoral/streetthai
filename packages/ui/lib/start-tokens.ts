/**
 * The five spoken syllable tones, the single-source-of-truth enum from ch.06.
 * Tone colors always mean spoken syllable tone, never consonant class.
 */
export const tones = ["mid", "low", "falling", "high", "rising"] as const;

export type Tone = (typeof tones)[number];

/**
 * The color behind every page in each theme. All in this file stands apart from `designTokens`, because an app
 * needs it in code as soon as it starts, and the whole table would come along.
 */
export const pageColors = { light: "#f9f7f7", dark: "#060607" } as const;

/** The name of every font size in `designTokens`. */
export const textSizeNames = [
  "uiXs",
  "uiSm",
  "uiMd",
  "uiLg",
  "uiXl",
  "uiNote",
  "uiLead",
  "uiLeadLg",
  "uiHeading",
  "uiSample",
  "uiXlWide",
  "uiTitle",
  "uiTitleWide",
  "uiScene",
  "uiNumber",
  "soundSm",
  "soundMd",
  "soundLg",
  "thaiLg",
  "thaiXl",
] as const;
