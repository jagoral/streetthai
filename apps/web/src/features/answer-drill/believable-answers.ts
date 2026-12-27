/**
 * What else somebody could well say after a phrase that has only one short answer in the library, by the
 * English of another answer there. Without them a choice such as "Would you like ice with that?" after "My
 * name's Sam." is out before the Learner has listened. Listen to answers takes these as wrong choices first.
 */
export const believableAnswers: Readonly<Record<string, readonly string[]>> = {
  "my-name-sam": ["I'm Bee. And you?", "Do you like it here?", "What do you do?"],
  "whats-your-name": ["Where are you from?", "I'm from Chiang Mai.", "I'm good."],
  "thank-you": ["It's nothing.", "See you!", "OK!"],
  sorry: ["What happened?", "Oh, sorry!", "Which one?"],
  "speak-slowly": ["I'll say it slowly.", "Just a moment, please.", "OK!"],
  "say-that-again": ["I'll speak slowly.", "Just a moment, please.", "Sorry!"],
  "how-do-you-say": ["Let's ask someone else.", "You speak really well!", "Sorry!"],
  "have-this-one": ["Just a moment, please.", "Which one, then?", "Sure."],
  "yes-please": ["Just a moment, please.", "Which one?", "Twenty baht."],
  "bottle-of-water": ["Twenty baht.", "Just a moment, please.", "OK!"],
  "where-from": ["I'm going to the market.", "I work online.", "My name's Bee."],
  "live-here": ["What do you do?", "My name's Bee.", "I'm so glad!"],
  "on-holiday": ["What do you do?", "I'm so glad!", "I work online."],
  "nice-to-meet-you": ["Where are you from?", "Do you like it here?", "I'm Bee. And you?"],
  "im-good": ["I'm so glad!", "What do you do?", "Do you like Thailand?"],
  "three-days": ["What do you do?", "Where are you from?", "You're really good!"],
  "what-do-you-do": ["I'm from Chiang Mai.", "Just out for a walk.", "I've been up north."],
  "im-a-teacher": ["Do you like it here?", "Where are you from?", "You're really good!"],
  studying: ["What do you do?", "I'm from Chiang Mai.", "You're really good!"],
  "speak-a-little-thai": ["You're really good!", "I'll speak slowly.", "What do you do?"],
  "thank-you-so-much": ["Come again!", "See you!", "I'm so glad!"],
  "no-chili": ["What would you like?", "Just a moment, please.", "Which one?"],
  "less-sweet": ["Would you like ice with that?", "Just a moment, please.", "Which one?"],
  "can-i-pay-by-card": ["Sure, go ahead.", "Wait a moment, please.", "Do you have small change?"],
  "stop-here": ["Where do you want to go?", "Wait a moment, please.", "Which one?"],
  "where-off-to": ["Busy with work.", "I'm good.", "I'm from Chiang Mai."],
  "out-for-walk": ["I think it'll rain later.", "Where are you going?", "I'm so glad!"],
  "long-time-no-see": ["Busy with work.", "You look tired, though.", "I'm so glad!"],
  "im-lost": ["What happened?", "Just have a look!", "It's on the second floor."],
  "to-hospital": [
    "What happened?",
    "Where do you want to go?",
    "Sure, no problem.",
    "Just a moment, please.",
  ],
  "call-an-ambulance": ["What happened?", "Just a moment, please.", "Sure, no problem."],
};
