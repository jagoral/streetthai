/**
 * What else somebody could well say after a phrase of the free Topics, by the English of another answer there.
 * Listen to answers takes these first as the third choice, beside the two answers of the phrase itself, so that no
 * choice is out before the Learner has listened.
 */
export const believableAnswers: Readonly<Record<string, readonly string[]>> = {
  "my-name-sam": ["You speak really well!", "What do you do?"],
  "thank-you": ["No worries!", "OK!"],
  "dont-understand": ["Let's ask someone else."],
  "speak-slowly": ["OK!", "Sure, no problem."],
  "im-off-see-you": ["Have you eaten yet?", "Just a moment, please."],
  "how-much": ["Just a moment, please.", "Wait a moment, please."],
  "have-this-one": ["Twenty baht.", "Just a moment, please."],
  "no-thank-you": ["Come again!", "Which one, then?"],
  "bottle-of-water": ["Twenty baht.", "Just a moment, please."],
  "check-bill": ["Do you have small change?", "I only take cash."],
  "dont-know": ["Just have a look!", "Where do you want to go?"],
  "learning-thai": ["You live here, right?", "What do you do?"],
  "where-from": ["I'm going to the market.", "My name's Bee."],
  "live-here": ["What do you do?", "You speak really well!"],
  "from-uk": ["What do you do?", "You speak really well!"],
  "on-holiday": ["What do you do?", "You speak really well!"],
  "im-a-teacher": ["You speak really well!", "Where are you from?"],
  "nice-to-meet-you": ["Where are you from?", "You live here, right?"],
  "hows-it-going": ["Have you eaten yet?", "Just out for a walk."],
  "yes-i-like-it": ["You live here, right?", "Where are you from?"],
  "eaten-already": ["Would you like another plate?", "Busy with work."],
  "table-for-two": ["OK!", "Sorry!"],
  "so-hot-today": ["Would you like ice with that?", "Just out for a walk."],
  "where-toilet": ["Come, I'll show you.", "Just a moment, please."],
  delicious: ["Thank you!", "I'm so glad!"],
  "speak-a-little-thai": ["What do you do?", "Where are you from?"],
  "less-sweet": ["Would you like ice with that?", "Just a moment, please."],
  takeaway: ["Sure, no problem.", "Which one?"],
  "can-i-pay-by-card": ["Wait a moment, please.", "Just a moment, please."],
  "pay-cash": ["Just a moment, please.", "Wait a moment, please."],
  "out-for-walk": ["I think it'll rain later.", "Where are you from?"],
  "long-time-no-see": ["Busy with work.", "I'm so glad!"],
  "help-me": ["Just a moment, please.", "OK, I'll call for you."],
  "to-hospital": ["OK, I'll call for you.", "Just a moment, please."],
  "call-an-ambulance": ["What happened?", "Where do you want to go?"],
  "how-do-you-say": ["Let's ask someone else.", "Just a moment, please."],
  "three-days": ["What do you do?", "Where are you from?"],
  "eat-here": ["Two people, right?", "Just a moment, please."],
  "no-bag": ["Twenty baht.", "Come again!"],
  "to-this-place": ["It's one hundred baht.", "Just a moment, please."],
  "call-the-police": ["They're on their way.", "Get in, quick!"],
};

/** Where the Learner says a phrase, when its answer fits only one place. A seller says "Come again!", and a friend does not. */
export const saidWhere: Readonly<Record<string, string>> = {
  "thank-you": "You say to a seller",
};
