/**
 * What else somebody could well say after a phrase of the free Topics, by the English of another answer there.
 * Listen to answers takes these first as the third choice, beside the two answers of the phrase itself, so that no
 * choice is out before the Learner has listened.
 */
export const believableAnswers: Readonly<Record<string, readonly string[]>> = {
  "my-name-sam": ["Do you like it here?", "What do you do?"],
  "thank-you": ["It's nothing.", "OK!"],
  "dont-understand": ["Let's ask someone else.", "Sorry!"],
  "speak-slowly": ["OK!", "Sure, no problem."],
  "im-off-see-you": ["Where are you going?", "Have you eaten yet?"],
  "how-much": ["Just a moment, please.", "Wait a moment, please."],
  "have-this-one": ["Just a moment, please.", "Sure."],
  "no-thank-you": ["Come again!", "Which one, then?"],
  "bottle-of-water": ["Twenty baht.", "Just a moment, please."],
  "check-bill": ["Do you have small change?", "I only take cash."],
  "dont-know": ["Just have a look!", "Where do you want to go?"],
  "learning-thai": ["Where did you learn?", "What do you do?"],
  "where-from": ["I live here too.", "I've been up north."],
  "live-here": ["What do you do?", "You speak really well!"],
  "from-uk": ["What do you do?", "Where did you learn?"],
  "nice-to-meet-you": ["Where are you from?", "Do you like it here?"],
  "hows-it-going": ["Not so well.", "You look tired, though."],
  "yes-i-like-it": ["Where have you been so far?", "Where are you from?"],
  "eaten-already": ["Would you like another plate?", "You look tired, though."],
  "table-for-two": ["OK!", "Sorry!"],
  "so-hot-today": ["Would you like ice with that?", "Where are you going?"],
  "where-toilet": ["I'll write it down.", "Just a moment, please."],
  delicious: ["Thank you!", "I'm so glad!"],
  "speak-a-little-thai": ["What do you do?", "I'll speak slowly."],
  "less-sweet": ["Would you like ice with that?", "Just a moment, please."],
  takeaway: ["Sure, no problem.", "Which one?"],
  "pay-by-scan": ["Wait a moment, please.", "Just a moment, please."],
  "pay-cash": ["Just a moment, please.", "Wait a moment, please."],
  "out-for-walk": ["Where are you going?", "I think it'll rain later."],
  "long-time-no-see": ["Busy with work.", "You look tired, though."],
  "help-me": ["Where do you want to go?", "Don't move."],
  "to-hospital": ["What happened?", "Don't move."],
  "call-an-ambulance": ["What happened?", "Where do you want to go?"],
};

/** Where the Learner says a phrase, when its answer fits only one place. A seller says "Come again!", and a friend does not. */
export const saidWhere: Readonly<Record<string, string>> = {
  "thank-you": "You say to a seller",
};
