import type { TalkOnlyLine } from "./types.ts";

const aboutYourDay =
  "It is evening. Somebody you know on your street asks where you have been today. You are at home again.";

/**
 * The lines of the talks that no Topic, Word Set or Core Word has, in the order of their worth, which is the
 * order they are recorded in.
 */
export const talkOnlyLines: readonly TalkOnlyLine[] = [
  {
    id: "ive-eaten",
    meaning: "I've eaten.",
    sentence: "statement",
    situation:
      "A neighbour or a colleague asks whether you have eaten yet, which is a friendly hello. You have.",
    intent: "Answer that you have eaten, in the two words that everybody says.",
    likedSoundSpelling: "gin lɛ́ɛo *",
  },
  {
    id: "where-were-you-today",
    meaning: "Where have you been today?",
    sentence: "question",
    saidBy: ["ploy", "landlady", "cook", "golf", "driver"],
    situation:
      "It is evening, and the learner comes home. The speaker knows the learner well and asks about the day.",
    intent: "Ask in a friendly way where the learner has been today.",
    likedSoundSpelling: "wan-níi bpai nǎi maa *",
  },
  {
    id: "went-to-work",
    meaning: "I was at work.",
    sentence: "statement",
    situation: aboutYourDay,
    intent:
      "Say that you went to work today and are back. It must not sound as if you go there now.",
    likedSoundSpelling: "bpai tam-ngaan maa *",
  },
  {
    id: "no-no",
    meaning: "No, no.",
    sentence: "statement",
    situation:
      "An older neighbour believes something wrong about you and asks you about it. You are about to say how it really is.",
    intent: "Say a soft no that sets it right and corrects nobody in a hard way.",
    likedSoundSpelling: "bplàao *",
  },
  {
    id: "and-you-ploy",
    meaning: "And you, Ploy?",
    sentence: "question",
    situation:
      "Ploy, a friend at work, has just asked you what you had for dinner. You have told her and ask her back.",
    intent:
      "Ask Ploy the same back, with her name in place of a word for you. Ploy is a usual nickname, written like the word for a gem.",
    likedSoundSpelling: "lɛ́ɛo plɔɔi lâ *",
  },
  {
    id: "so-what-did-they-say",
    meaning: "So what did they say?",
    sentence: "question",
    saidBy: ["ploy"],
    situation:
      "The learner has just asked a colleague whether they have eaten, and comes back to Ploy, who is curious.",
    intent: "Ask what that person answered. It sounds like a chat between friends.",
    likedSoundSpelling: "lɛ́ɛo káo wâa ngai *",
  },
  {
    id: "they-said-eaten",
    meaning: "They said they had eaten already.",
    sentence: "statement",
    situation:
      "You asked a colleague whether they had eaten. Now Ploy wants to know what they answered.",
    intent: "Tell Ploy that this person said that they had eaten already.",
    likedSoundSpelling: "káo bɔ̀ɔk wâa gin lɛ́ɛo *",
  },
  {
    id: "hasnt-your-colleague-eaten",
    meaning: "I hear your colleague hasn't eaten yet?",
    sentence: "question",
    saidBy: ["landlady"],
    situation:
      "The landlady has heard some news about the learner's colleague, and it is wrong. She asks the learner about it on the stairs.",
    intent:
      "Ask whether it is true what she hears, that the friend from the learner's work has not eaten yet.",
    likedSoundSpelling: "dâi-yin wâa pʉ̂an tîi tam-ngaan yang mâi dâai gin kâao rə̌ə *",
  },
  {
    id: "dont-you-like-mango",
    meaning: "I hear you don't like mango?",
    sentence: "question",
    saidBy: ["landlady"],
    situation:
      "Somebody has told the landlady that the learner does not like mango, and it is wrong. She is surprised and asks the learner.",
    intent: "Ask whether the news is true that the learner does not like mango.",
    likedSoundSpelling: "dâai kàao wâa mâi chɔ̂ɔp má-mûang rə̌ə *",
  },
  {
    id: "sounds-good",
    meaning: "Sounds good!",
    sentence: "statement",
    saidBy: ["ploy"],
    situation:
      "The learner has just told Ploy what they had for dinner. She has not seen the food.",
    intent:
      "Say that this dinner sounds really tasty, as people do when somebody tells them about food. She does not ask for any of it.",
    likedSoundSpelling: "nâa-gin jang ləəi *",
  },
  {
    id: "i-hear-you-had-noodles",
    meaning: "I hear you went for noodles?",
    sentence: "question",
    saidBy: ["cook"],
    situation:
      "The learner often eats at Aunt Noi's stall. Somebody has told her that the learner ate noodles somewhere else, and she asks about it with a smile.",
    intent: "Ask whether the news is true that the learner went and had noodles.",
    likedSoundSpelling: "dâai kàao wâa bpai gin gǔai-dtǐao maa rə̌ə *",
  },
  {
    id: "want-it-spicy",
    meaning: "Do you want it spicy?",
    sentence: "question",
    saidBy: ["cook"],
    situation: "The learner has just ordered a dish at her stall, and she begins to cook it.",
    intent: "Ask whether the learner wants it spicy.",
    likedSoundSpelling: "ao pèt mái *",
  },
  {
    id: "not-spicy-ready",
    meaning: "The not-spicy one is ready!",
    sentence: "statement",
    saidBy: ["cook", "ploy"],
    situation:
      "Several people wait for their food at a busy stall. The plate without chili is ready, and the cook calls it out so that the right person comes.",
    intent: "Call out that the plate that is not spicy is ready to take.",
    hint: "Two parts with a short pause between them: which one, and that it is ready.",
    likedSoundSpelling: "mâi pèt _ dâai lɛ́ɛo *",
  },
  {
    id: "shes-nine",
    meaning: "She's only nine.",
    sentence: "statement",
    saidBy: ["golf"],
    situation:
      "Golf has lost his first boxing practice against a child, and a friend has asked how old she is. They laugh about it.",
    intent: "Say that she is only nine years old, with the word for the years of a child.",
    leavesOutPoliteWord: true,
    likedSoundSpelling: "gâao kùap eeng",
  },
  {
    id: "wasnt-it-good",
    meaning: "Wasn't it good?",
    sentence: "question",
    saidBy: ["cook"],
    situation:
      "Somebody has told Aunt Noi that the learner did not like her soup. She is a little worried and asks the learner.",
    intent: "Ask whether the food was not good.",
    likedSoundSpelling: "mâi à-rɔ̀i rə̌ə *",
  },
  {
    id: "again-already",
    meaning: "Again?",
    sentence: "question",
    saidBy: ["ploy"],
    situation:
      "The learner tells Ploy that they had fried rice for dinner, for the third evening. She laughs.",
    intent: "Ask with a laugh whether it was that again already.",
    likedSoundSpelling: "ìik lɛ́ɛo rə̌ə *",
  },
  {
    id: "im-married",
    meaning: "Yes, I am. (married)",
    sentence: "statement",
    situation: "Your landlady asks in a friendly way whether you are married. You are.",
    intent: "Answer that you are married, as short as people say it after that question.",
    likedSoundSpelling: "dtɛ̀ng lɛ́ɛo *",
  },
  {
    id: "are-you-married",
    meaning: "Are you married?",
    sentence: "question",
    saidBy: ["landlady"],
    situation:
      "The learner has lived in her building for ten days. They talk on the stairs, and she is curious in a friendly way.",
    intent: "Ask whether the learner is married yet.",
    likedSoundSpelling: "dtɛ̀ng-ngaan rʉ̌ʉ yang *",
  },
  {
    id: "went-to-7-eleven",
    meaning: "I went to the 7-Eleven.",
    sentence: "statement",
    situation: aboutYourDay,
    intent:
      "Say that you went to the 7-Eleven today and are back, with the short name that everybody uses for the shop.",
    likedSoundSpelling: "bpai see-wên maa *",
  },
  {
    id: "they-spoke-fast",
    meaning: "They spoke fast, I didn't catch it.",
    sentence: "statement",
    situation:
      "You asked a colleague something in Thai, and they answered too fast for you. Now Ploy wants to know what they said.",
    intent: "Tell Ploy that this person spoke fast and that you could not follow.",
    likedSoundSpelling: "káo pûut reo _ fang mâi tan *",
  },
  {
    id: "went-to-the-mall",
    meaning: "I went to the shopping centre.",
    sentence: "statement",
    situation: aboutYourDay,
    intent: "Say that you walked around in a shopping centre today and are back.",
    likedSoundSpelling: "bpai dəən hâang maa *",
  },
  {
    id: "did-paperwork",
    meaning: "I had paperwork to do.",
    sentence: "statement",
    situation: aboutYourDay,
    intent:
      "Say that you went to an office to get some papers done today, such as your visa, and are back. Name no office.",
    likedSoundSpelling: "bpai tam èek-gà-sǎan maa *",
  },
  {
    id: "mint-and-beam",
    meaning: "This is Mint, and this is Beam.",
    sentence: "statement",
    saidBy: ["ploy"],
    situation:
      "Ploy brings two friends from work to lunch. The learner meets them for the first time.",
    intent:
      "Introduce both friends in one short line. Mint is a woman and Beam is a man, and both are usual nicknames from English.",
    likedSoundSpelling: "nîi mín gàp biim *",
  },
  {
    id: "dont-let-him-know",
    meaning: "Don't let him find out!",
    sentence: "statement",
    saidBy: ["cook"],
    situation:
      "Everybody on the street knows something funny about the old motorbike driver, and he does not know that they know. Aunt Noi says this to the learner in a low voice.",
    intent: "Ask the learner not to let the old driver find out. She calls him uncle.",
    leavesOutPoliteWord: true,
    likedSoundSpelling: "yàa hâi lung rúu ná",
  },
  {
    id: "is-thailand-hot",
    meaning: "Is Thailand hot for you?",
    sentence: "question",
    saidBy: ["guest"],
    situation: "They sit at one table at a dinner. She makes small talk with the learner.",
    intent: "Ask whether the learner finds Thailand hot.",
    likedSoundSpelling: "mʉang tai rɔ́ɔn mái *",
  },
  {
    id: "my-daughter",
    meaning: "My daughter.",
    sentence: "statement",
    saidBy: ["driver"],
    situation: "The learner has asked him who the woman is that he talks to on the phone.",
    intent: "Answer that it is his daughter, with nothing but that word and the polite word.",
    likedSoundSpelling: "lûuk-sǎao *",
  },
  {
    id: "he-isnt-in",
    meaning: "He isn't in.",
    sentence: "statement",
    saidBy: ["golf"],
    situation:
      "Somebody knocks at Golf's door and calls his name. Golf does not want to see him and answers through the door, as if he were somebody else.",
    intent: "Say that Golf is not at home, without his name.",
    likedSoundSpelling: "mâi yùu *",
  },
  {
    id: "everybody-knows",
    meaning: "Everybody knows.",
    sentence: "statement",
    saidBy: ["mint"],
    situation:
      "The old motorbike driver, whom everybody calls uncle, believes that he has a secret. Mint tells him the truth, low and kindly.",
    intent: "Tell him that they all know it already.",
    hint: "She may call him uncle. The polite word can stand only at the very end of the line.",
    likedSoundSpelling: "káo rúu gan mòt lɛ́ɛo *",
  },
  {
    id: "have-you-eaten-older",
    meaning: "Have you eaten yet? (to somebody older)",
    sentence: "question",
    situation: "It is noon. You ask a colleague who is some years older than you.",
    intent:
      "Ask whether they have eaten yet, as a friendly hello, and begin with the word for you to somebody a little older.",
    likedSoundSpelling: "pîi gin kâao rʉ̌ʉ yang *",
  },
  {
    id: "not-yet-come-along",
    meaning: "Not yet. Shall we go and eat together?",
    sentence: "question",
    saidBy: ["colleague"],
    situation: "It is noon. The learner, who is younger, has just asked her whether she has eaten.",
    intent: "Answer not yet, and ask whether the learner would like to go and eat with her.",
    leavesOutPoliteWord: true,
    likedSoundSpelling: "yang ləəi _ bpai gin dûai-gan mái",
  },
  {
    id: "ill-start-eating",
    meaning: "I'll start eating, then, OK?",
    sentence: "statement",
    saidBy: ["golf"],
    situation:
      "Golf and the learner wanted to have dinner together. The learner writes that it gets late, and Golf is hungry.",
    intent: "Say that in this case he eats first, and ask whether that is all right.",
    likedSoundSpelling: "ngán gin gɔ̀ɔn ná *",
  },
  {
    id: "this-is-bank",
    meaning: "This is Bank, my friend.",
    sentence: "statement",
    saidBy: ["golf"],
    situation: "Golf comes with a friend, and the learner meets him for the first time.",
    intent:
      "Introduce him as Bank, his friend. Bank is a usual nickname from English. Golf says my with the word that a man uses for I.",
    likedSoundSpelling: "nîi bɛ́ng _ pʉ̂an pǒm *",
  },
  {
    id: "is-golf-good",
    meaning: "Is Golf good at boxing?",
    sentence: "question",
    saidBy: ["bank"],
    situation:
      "Golf has told Bank that he is a great boxer. Bank is not sure and asks the learner when Golf does not hear it.",
    intent:
      "Ask whether Golf boxes well. Golf is a usual nickname from English, written like the sport.",
    likedSoundSpelling: "gɔ́ɔp dtɔ̀i muai gèng mái *",
  },
  {
    id: "i-know-already",
    meaning: "I know.",
    sentence: "statement",
    saidBy: ["bank"],
    situation:
      "The learner tells Bank that Golf is no great boxer. Bank has known it for weeks and smiles.",
    intent: "Say that he knew it all along.",
    likedSoundSpelling: "rúu yùu lɛ́ɛo *",
  },
  {
    id: "one-of-us-now",
    meaning: "This one is one of us now. (from our street)",
    sentence: "statement",
    saidBy: ["driver"],
    situation:
      "The learner has lived on the street for two months. Late in the evening the old driver talks warmly about the learner, to himself and his motorbike.",
    intent: "Say that this person belongs to our lane now, with the word for a small side street.",
    leavesOutPoliteWord: true,
    likedSoundSpelling: "kon níi bpen kon nai sɔɔi rao lɛ́ɛo ná",
  },
  {
    id: "called-home",
    meaning: "I called my family today.",
    sentence: "statement",
    situation: "It is evening. Somebody you know on your street asks what you did today.",
    intent: "Say that you called your family at home today and talked with them.",
    likedSoundSpelling: "wan-níi too kui gàp tîi bâan *",
  },
  {
    id: "friends-birthday",
    meaning: "I was at a friend's birthday party.",
    sentence: "statement",
    situation: aboutYourDay,
    intent: "Say that you went to the birthday party of a friend and are back.",
    likedSoundSpelling: "bpai ngaan wan-gə̀ət pʉ̂an maa *",
  },
  {
    id: "each-fifteen-baht",
    meaning: "Fifteen baht each.",
    sentence: "statement",
    saidBy: ["seller"],
    situation:
      "The learner looks at the small wrapped pineapple pies on her table and asks how much they are.",
    intent:
      "Say that one of them costs fifteen baht, so that nobody takes it for the price of all.",
    likedSoundSpelling: "an lá sìp hâa bàat *",
  },
  {
    id: "eat-it-like-this",
    meaning: "You eat it like this.",
    sentence: "statement",
    saidBy: ["ploy"],
    situation:
      "Ploy has cooked something that the learner has never had. She shows how people eat it.",
    intent: "Say that one eats it in this way, while she shows it.",
    likedSoundSpelling: "gin bɛ̀ɛp-níi *",
  },
  {
    id: "and-you-golf",
    meaning: "And you, Golf?",
    sentence: "question",
    situation:
      "Golf, a neighbour of about your age, has just asked you what you did today. You have told him and ask him back.",
    intent:
      "Ask Golf the same back, with his name in place of a word for you. Golf is a usual nickname from English, written like the sport.",
    likedSoundSpelling: "lɛ́ɛo gɔ́ɔp lâ *",
  },
  {
    id: "went-for-a-walk",
    meaning: "I went for a walk.",
    sentence: "statement",
    situation: aboutYourDay,
    intent:
      "Say that you went for a walk for fun today and are back. It must not sound as if you go now.",
    likedSoundSpelling: "bpai dəən lên maa *",
  },
  {
    id: "how-was-your-day",
    meaning: "How was your day?",
    sentence: "question",
    saidBy: ["ploy", "landlady"],
    situation: "It is evening, and the speaker meets the learner, whom she knows well.",
    intent: "Ask how the day was today.",
    likedSoundSpelling: "wan-níi bpen ngai bâang *",
  },
  {
    id: "ill-open-the-room",
    meaning: "I'll open the room for the technician.",
    sentence: "statement",
    saidBy: ["landlady"],
    situation:
      "A technician comes today to repair the air conditioner in the learner's room. The learner has to work and asks what to do. They both agree that she lets him in.",
    intent: "Tell the learner that she will open the room for the technician herself.",
    likedSoundSpelling: "dǐao bpə̀ət hɔ̂ng hâi châng eeng ná *",
  },
  {
    id: "free-this-evening",
    meaning: "I'm free this evening after all.",
    sentence: "statement",
    saidBy: ["ploy"],
    situation: "Ploy had no time for dinner with the learner today. Now her plans have changed.",
    intent: "Tell the learner that she is free this evening now.",
    likedSoundSpelling: "yen níi wâang lɛ́ɛo ná *",
  },
  {
    id: "so-many-questions",
    meaning: "So many questions!",
    sentence: "statement",
    saidBy: ["golf"],
    situation: "Golf's best friend asks the learner one question after the other. Golf laughs.",
    intent: "Tell his friend with a laugh that he asks a lot.",
    leavesOutPoliteWord: true,
    likedSoundSpelling: "tǎam yə́ jang",
  },
  {
    id: "what-last-night",
    meaning: "What did you have for dinner yesterday?",
    sentence: "question",
    saidBy: ["ploy"],
    situation: "It is morning at work. Ploy always wants to know what the learner eats.",
    intent: "Ask what the learner ate yesterday evening.",
    likedSoundSpelling: "mʉ̂a-waan yen gin à-rai *",
  },
  {
    id: "power-was-out",
    meaning: "The power was out today.",
    sentence: "statement",
    situation: "It is evening. Somebody you know on your street asks how your day was.",
    intent: "Say that the electricity was off today.",
    likedSoundSpelling: "wan-níi fai dàp *",
  },
];
