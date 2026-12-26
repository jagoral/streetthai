/**
 * What else somebody could well say after a phrase that has only one short answer in the library, by the
 * English of another answer there. Without them a choice such as "Would you like ice with that?" after "My
 * name's Sam." is out before the Learner has listened. Listen to answers takes these as wrong choices first.
 */
export const believableAnswers: Readonly<Record<string, readonly string[]>> = {
  "my-name-sam": ["I'm Bee. And you?", "Do you like it here?", "What do you do?"],
  "thank-you": ["OK!", "Twenty baht.", "Which one?"],
  sorry: ["What happened?", "Oh, sorry!", "Which one?"],
  "speak-slowly": ["I'll write it down.", "Where did you learn?", "OK!"],
  "have-this-one": ["Just a moment, please.", "Which one, then?", "Sure."],
  "bottle-of-water": ["Twenty baht.", "Just a moment, please.", "OK!"],
  "live-here": ["What do you do?", "Where are you from?", "Where did you learn?"],
  "on-holiday": ["What do you do?", "Do you like it here?", "Where are you going?"],
  "nice-to-meet-you": ["Where are you from?", "Do you like it here?", "I'm Bee. And you?"],
  "im-good": ["I'm so glad!", "Where are you going?", "Have you eaten yet?"],
  "im-a-teacher": ["Do you like it here?", "Where are you from?", "You're really good!"],
  studying: ["Where did you learn?", "Do you like it here?", "What do you do?"],
  "speak-a-little-thai": ["You're really good!", "I'll speak slowly.", "What do you do?"],
  "thank-you-so-much": ["Come again!", "See you!", "I'm so glad!"],
  "no-chili": ["What would you like?", "Just a moment, please.", "Which one?"],
  "less-sweet": ["Would you like ice with that?", "Just a moment, please.", "Which one?"],
  "pay-by-scan": ["Sure, go ahead.", "Wait a moment, please.", "Do you have small change?"],
  "stop-here": ["Where do you want to go?", "Wait a moment, please.", "Which one?"],
  "where-off-to": ["Busy with work.", "I'm good.", "I'm from Chiang Mai."],
  "out-for-walk": ["I think it'll rain later.", "Where are you going?", "I'm so glad!"],
  "long-time-no-see": ["Busy with work.", "You look tired, though.", "I'm so glad!"],
  "im-lost": ["What happened?", "Just have a look!", "It's on the second floor."],
  "to-hospital": ["What happened?", "Where do you want to go?", "Sure, no problem.", "Don't move."],
};

/** Where the Learner says a phrase, when its answer fits only one place. A seller says "Come again!", and a friend does not. */
export const saidWhere: Readonly<Record<string, string>> = {
  "thank-you": "You say to a seller",
};
