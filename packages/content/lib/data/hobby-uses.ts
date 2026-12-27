import type { NewVerbLine, VerbUseSource } from "./verb-uses.ts";

/**
 * Three lines for each word of the Word Set "Hobbies", by its word card: "I like …",
 * "I don't really like …" and a question. Most questions say "like" too, because
 * "Do you watch football?" can also be heard as an invitation. The gym is asked about as a
 * habit, as people do. Somebody who has just met the other person says "don't really like",
 * because a plain "don't like" can sound blunt.
 */
export const hobbyUses: Readonly<Record<string, readonly VerbUseSource[]>> = {
  "word-go-to-the-sea": [
    likes("sea", "going to the sea"),
    notReally("sea", "going to the sea"),
    asks("sea", "Do you like going to the sea?", "like, go, sea, and the question word"),
  ],
  "word-travel": [
    { answer: "I like going on trips.", to: "what-do-you-like-doing" },
    notReally("travel", "going on trips"),
    asks("travel", "Do you like going on trips?", "like, go on a trip, and the question word"),
  ],
  "word-go-to-cafes": [
    likes("cafes", "going to cafés"),
    notReally("cafes", "going to cafés"),
    asks("cafes", "Do you like going to cafés?", "like, go, café, and the question word"),
  ],
  "word-walk-around-markets": [
    likes("markets", "walking around markets"),
    notReally("markets", "walking around markets"),
    asks(
      "markets",
      "Do you like walking around markets?",
      "like, walk, market, and the question word",
    ),
  ],
  "word-listening-to-music": [
    { phrase: "like-music" },
    notReally("music", "listening to music"),
    { phrase: "what-kind-of-music" },
  ],
  "word-watching-films": [
    likes("films", "watching films"),
    notReally("films", "watching films"),
    { phrase: "do-you-like-films" },
  ],
  "word-watch-series": [
    likes("series", "watching series"),
    notReally("series", "watching series"),
    asks("series", "Do you like watching series?", "like, watch, series, and the question word"),
  ],
  "word-sing": [
    likes("singing", "singing"),
    notReally("singing", "singing"),
    asks("singing", "Do you like singing?", "like, sing, song, and the question word"),
  ],
  "word-football": [
    likes("football", "playing football"),
    notReally("football", "playing football"),
    asks("football", "Do you like playing football?", "like, kick, ball, and the question word"),
  ],
  "word-watch-football": [
    likes("watch-football", "watching football"),
    notReally("watch-football", "watching football"),
    asks(
      "watch-football",
      "Do you like watching football?",
      "like, watch, ball, and the question word",
    ),
  ],
  "word-do-muay-thai": [
    likes("muay-thai", "doing Muay Thai"),
    notReally("muay-thai", "doing Muay Thai"),
    asks("muay-thai", "Do you like doing Muay Thai?", "like, do boxing, and the question word"),
  ],
  "word-watch-muay-thai": [
    likes("watch-muay-thai", "watching Muay Thai"),
    notReally("watch-muay-thai", "watching Muay Thai"),
    asks(
      "watch-muay-thai",
      "Do you like watching Muay Thai?",
      "like, watch, boxing, and the question word",
    ),
  ],
  "word-go-to-the-gym": [
    likes("gym", "going to the gym"),
    notReally("gym", "going to the gym"),
    asks("gym", "Do you ever go to the gym?", "go, gym, at all, and the question word"),
  ],
  "word-run": [
    likes("running", "running"),
    notReally("running", "running"),
    asks("running", "Do you like running?", "like, run, and the question word"),
  ],
  "word-swim": [
    likes("swimming", "swimming"),
    notReally("swimming", "swimming"),
    { phrase: "can-you-swim" },
  ],
  "word-yoga": [
    likes("yoga", "doing yoga"),
    notReally("yoga", "doing yoga"),
    asks("yoga", "Do you like doing yoga?", "like, do, yoga, and the question word"),
  ],
  "word-hike": [
    likes("hiking", "hiking"),
    notReally("hiking", "hiking"),
    asks("hiking", "Do you like hiking?", "like, hike, and the question word"),
  ],
  "word-play-games": [
    likes("games", "playing games"),
    notReally("games", "playing games"),
    asks("games", "Do you like playing games?", "like, play, game, and the question word"),
  ],
  "word-cooking": [
    { phrase: "like-cooking" },
    notReally("cooking", "cooking"),
    asks("cook", "Can you cook?", "make food, know how to, and the question word"),
  ],
  "word-reading": [
    likes("reading", "reading"),
    notReally("reading", "reading"),
    asks("reading", "Do you like reading?", "like, read, book, and the question word"),
  ],
  "word-taking-photos": [
    likes("photos", "taking photos"),
    notReally("photos", "taking photos"),
    asks("photos", "Do you like taking photos?", "like, take, picture, and the question word"),
  ],
};

/** The lines that are recorded for the hobbies alone. The app shows none of them before they have sound. */
export const newHobbyLines: readonly NewVerbLine[] = Object.values(hobbyUses).flatMap((uses) =>
  uses.flatMap((use) => ("line" in use ? [use] : [])),
);

function likes(id: string, doing: string): NewVerbLine {
  return {
    line: `hobby-like-${id}`,
    meaning: `I like ${doing}`,
    sentence: "statement",
    situation: "Somebody you have just met asks what you like to do.",
    intent: `Say that you like ${doing}: like, then the everyday words for the activity, as its word card says them.`,
  };
}

function notReally(id: string, doing: string): NewVerbLine {
  return {
    line: `hobby-not-really-${id}`,
    meaning: `I don't really like ${doing}`,
    sentence: "statement",
    situation: `Somebody you have just met talks about ${doing}. It is not for you, and you say so gently.`,
    intent: `Say that you do not like ${doing} much: not really, like, then the everyday words for the activity, as its word card says them.`,
  };
}

function asks(id: string, meaning: string, words: string): NewVerbLine {
  return {
    line: `hobby-ask-${id}`,
    meaning,
    sentence: "question",
    situation: "You have just met somebody and ask about their free time.",
    intent: `Ask it as people really do: ${words}. The activity is said as on its word card.`,
  };
}
