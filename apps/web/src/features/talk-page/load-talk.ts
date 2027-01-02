/** Loads the page of the talk, which *Today* asks for before somebody taps Start. */
export const loadTalk = async () => (await import("./talk-open.tsx")).TalkOpen;
