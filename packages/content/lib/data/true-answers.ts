import type { LineToRecordId } from "./lines-to-record.ts";
import type { TalkLineId } from "./talk-lines.ts";

/**
 * What a Learner can truly say about each small picture of a day, the best one first: a whole line where one is
 * recorded, else the single word, which is a natural answer in Thai, else something general that is true. A line of
 * `linesToRecord` stands where it belongs, and answers as soon as a pack holds it.
 */
export const dayAnswerIds = {
  park: ["went-for-a-walk", "out-for-walk", "word-park"],
  birthday: ["friends-birthday", "that-was-fun", "at-the-weekend#2"],
  taxi: ["word-taxi"],
  parcel: ["im-happy"],
  "island-boat": ["what-did-you-do-yesterday#2", "word-island", "word-boat"],
  "power-cut": ["power-was-out", "weather-today#1", "internet-down"],
  laundry: ["word-do-laundry", "what-did-you-do-yesterday#1"],
  airport: ["word-airport", "word-plane"],
  "video-call": ["called-home", "what-did-you-do-yesterday#1"],
  "nothing-special": ["what-are-you-doing#1"],
  "work-desk": ["went-to-work", "word-do-work"],
  market: ["where-off-to#2", "word-walk-around-markets"],
  pool: ["word-swim"],
  paperwork: ["did-paperwork", "worn-out", "word-tired"],
  cinema: ["word-watching-films"],
  "iced-coffee": ["core-iced-coffee", "iced-coffee", "word-go-to-cafes"],
  "muay-thai": ["core-learning-muay-thai", "word-do-muay-thai"],
  waterfall: ["word-waterfall", "word-travel"],
  games: ["word-play-games"],
  "work-cafe": ["went-to-work", "work-online", "word-go-to-cafes"],
  "ill-home": ["dont-feel-well", "what-did-you-do-yesterday#1"],
  "shopping-centre": ["went-to-the-mall", "word-travel"],
  gym: ["word-go-to-the-gym"],
  "motorbike-ride": ["word-travel", "word-motorbike"],
  "traffic-jam": ["core-lots-of-cars", "im-bored"],
  massage: ["one-hour-massage"],
  mountains: ["word-mountain", "word-hike", "word-travel"],
  "cooked-home": ["word-cooking"],
  haircut: ["a-haircut"],
  "dinner-friends": ["core-eating-with-a-friend", "at-the-weekend#2"],
  "heavy-rain": ["its-raining", "word-rain"],
  "long-walk": ["went-for-a-walk", "out-for-walk", "word-do-walk"],
  bus: ["word-bus"],
  "slept-in": ["slept-well#1", "word-do-sleep"],
  "very-hot": ["weather-today#1", "word-hot-weather"],
  "convenience-store": ["went-to-7-eleven", "word-shop"],
  music: ["word-listening-to-music"],
  "stayed-home": ["what-did-you-do-yesterday#1", "at-the-weekend#1"],
  "street-food": ["delicious", "eaten-already"],
  book: ["word-reading"],
  visit: ["core-meet-a-friend", "core-friends-home", "at-the-weekend#2"],
  meeting: ["hows-it-going#2", "word-do-work"],
  sea: ["what-did-you-do-yesterday#2", "word-sea"],
  skytrain: ["word-skytrain"],
} as const satisfies Readonly<Record<string, readonly (TalkLineId | LineToRecordId)[]>>;

export type DayPicture = keyof typeof dayAnswerIds;

/** What answers for a dish after its short orders: its name as an order of its own, or the word for it. */
export const dishAnswerIds: Readonly<Record<string, readonly TalkLineId[]>> = {
  "khao-pad": ["word-fried-rice"],
  "khao-kai-jiao": ["word-omelette"],
  "pad-thai": ["word-pad-thai"],
  "khao-soi": ["word-khao-soi"],
  "boat-noodles": ["word-noodles"],
  "pad-see-ew": ["word-noodles"],
  "tom-yum-noodles": ["word-noodles"],
  "tom-yum-goong": ["word-tom-yum"],
  "green-curry": ["word-green-curry"],
  "massaman-curry": ["word-massaman-curry"],
  "panang-curry": ["word-curry"],
  "som-tam": ["word-papaya-salad"],
  "moo-ping": ["dish-moo-ping"],
  "gai-yang": ["word-grilled-chicken"],
  "sai-krok-isan": ["dish-sai-krok-isan"],
  "sticky-rice": ["word-sticky-rice", "dish-sticky-rice"],
  "mango-sticky-rice": ["word-mango-sticky-rice"],
};

/** What a line says as an answer about yesterday or today, where its card says it about now or asks for something. */
export const answerMeanings: Readonly<Partial<Record<TalkLineId, string>>> = {
  "weather-today#1": "It was very hot.",
  "work-online": "I worked online.",
  "worn-out": "I was worn out.",
  "im-bored": "I was bored.",
  "im-happy": "I was so glad.",
  "dont-feel-well": "I didn't feel well.",
  "internet-down": "The internet was down.",
  "core-lots-of-cars": "There were a lot of cars.",
  "core-learning-muay-thai": "I had a Muay Thai class.",
  "out-for-walk": "I went for a walk.",
  "where-off-to#2": "I went to the market.",
  "at-the-weekend#2": "I went out with friends.",
  "at-the-weekend#1": "I stayed at home and rested.",
  "a-haircut": "I had a haircut.",
  "one-hour-massage": "A Thai massage, for an hour.",
  "iced-coffee": "An iced coffee.",
  "its-raining": "It rained.",
  "slept-well#1": "I slept really well.",
  "core-eating-with-a-friend": "I ate with a friend.",
  "core-meet-a-friend": "I went to meet a friend.",
  "dish-moo-ping": "Moo ping, five sticks.",
  "dish-sai-krok-isan": "Sai krok Isan, one stick.",
  "dish-sticky-rice": "Sticky rice, one packet.",
};
