import {
  answer,
  at,
  beat,
  bigTalkHere,
  chooseLine,
  closing,
  dayQuestion,
  firstOf,
  go,
  ifSaid,
  inTheEvening,
  large,
  lengths,
  lineOf,
  listenFirst,
  meaning,
  needed,
  orBriefly,
  quote,
  returnsWith,
  says,
  seen,
  thingsAfter,
  toFamily,
  told,
  when,
  word,
  you,
  type EveningScript,
  type Says,
  type Turns,
  type When,
  type WordOf,
  type You,
} from "../script.ts";
import { shortDinner } from "./big-talks.ts";
import { firstDinner, whatYouBring } from "./day-questions.ts";
import {
  aboutAMeal,
  alreadyFull,
  eatenAlready,
  fromThreeMinutes,
  inOneMinute,
  inSixMinutes,
  toldTheStreet,
} from "./story-parts.ts";

const firstSchoolBook = orBriefly(
  "It is seven in the morning. Golf has brought you his first school book. The bookmark is on page nine, because he never got any further.",
  "Golf has brought you his first school book. The bookmark is on page nine: he never got any further.",
);

const riceInHisOnlyPot =
  "It is seven in the morning. Golf has cooked rice for you, and it is in his only pot.";

const atTheTable = inTheEvening(at("dinner"));

const meNeither = { "dont-know": "I don't know, either." };

const theyAllKnew = [
  large("So Golf and your landlady wrote your name."),
  "Bpâa Noi didn't want to write a wrong name. So she wrote nothing.",
] as const;

const hisOwnCard =
  "In the morning Golf stands at your door with one of the small cards, and he looks at his feet. It has your name on it, and he wrote it himself.";

const askedForTheReason = [says.golf("sorry"), hisOwnCard, go("Ask him why")] as const;

const loudEnoughForTwo = inOneMinute(
  "He has had engines around him for forty years. So say it loud enough for two.",
);

const aLineForTheStreet = {
  ...toldTheStreet,
  before: {
    heat: [loudEnoughForTwo],
    learn: [loudEnoughForTwo, fromThreeMinutes("He sees the Thai book in your bag.")],
    food: [loudEnoughForTwo],
  },
};

const bananaOnYourDesk = [
  says.ploy("sorry"),
  "Ploy puts a banana on your desk. “It was me,” she says. “On your first day, and on purpose.”",
] as const;

const notAngry = answer("no-worries", {
  asks: "Are you angry with her?",
  why: "You aren't angry with her.",
});

const iceToo = meaning(
  { "bottle-of-water#2": "Would you like some ice, too?" },
  says.landlady("bottle-of-water#2"),
);

const lessons = says.landlady("learn-to-cook#1", "“I can teach you!” says your landlady.");

const onlyGoodManners = "Between neighbours the first no is only good manners.";

const aBigThankYou = (why: string) =>
  answer("thank-you-so-much", { asks: "That needs a big thank you:", why });

const moreAndMore = [
  large("She leaves the bucket in front of your door."),
  onlyGoodManners,
  go("Climb over it"),
] as const;

const alsoAtTheStall = afterYourLine({
  heat: [
    at("dinner"),
    firstOf(
      [
        says.cook("bottle-of-water#2"),
        "In the evening at the stall you hear the same question once more.",
        you("core-no-ice"),
      ],
      ["At the stall Bpâa Noi is already holding a glass of ice for you.", you("no-thank-you")],
    ),
    says.cook("no-chili#1"),
    large("She takes the ice out again, piece by piece."),
    "Then she puts it beside your glass, for later.",
    go("Go home"),
  ],
  learn: [
    at("dinner"),
    "Before that you eat at the stall, and Bpâa Noi reads the whole menu to you, one word a minute.",
    you("speak-a-little-thai"),
    says.cook("speak-a-little-thai#2"),
    large("She says that very slowly, too."),
    go("Go home"),
  ],
  food: [
    at("dinner"),
    says.cook("not-yet-hungry#1"),
    "At the stall three soups are waiting for you.",
    you(alreadyFull),
    at("stall"),
    says.cook("no-thank-you#1"),
    large("She fills all three into bags."),
    "For later.",
    go("Go home"),
  ],
});

const hisOwnLine = [
  says.golf("no-thank-you"),
  large("That is your own line from this morning."),
  "So you know what it is worth, and you put it down in front of his door.",
  go("Good night"),
] as const;

const stillPolite = answer("no-thank-you", {
  asks: "Say it once more, just as politely:",
  why: "It doesn't help, but it is polite.",
});

const reallyHungry = [
  at("dinner"),
  says.cook("delicious#2"),
  orBriefly(
    "For two days you have said no to everything. But now you sit at the stall, and you are really hungry.",
    "You have said no for two days. Now you are hungry.",
  ),
  needed(you("yes-please")),
] as const;

const aCalmStreet =
  "And three more that aren't hers. So you don't need a no. You need a line that makes the whole street calm.";

const illGoTomorrow = toFamily(says.driver("core-ill-go-tomorrow", "“I'll go tomorrow,” he says."));

const goingToday = dayQuestion("where-to", {
  about: "plans",
  asks: [
    says.driver("and-you"),
    "He reaches for his helmet. And today he asks you, too.",
    large("Where are you going today?"),
  ],
  answers: {
    work: { words: "To work", say: ["core-going-to-work", "out-for-walk"], after: [] },
    walk: { words: "Just for a walk", say: "out-for-walk", after: [] },
    friend: { words: "To a friend", say: ["core-meet-a-friend", "out-for-walk"], after: [] },
    home: { words: "Back to my room", say: ["core-going-back-to-room", "out-for-walk"], after: [] },
    market: { words: "To the market, too", say: "where-off-to#2", after: [] },
  },
  after: [],
  quiet: "Somewhere else",
});

const golfWantsToRun = firstOf(
  [
    at("boxing"),
    says.golf("core-will-you-go"),
    "Golf already has his shoes on, and he wants to run after him.",
    you("core-have-to-work"),
  ],
  [
    at("boxing"),
    "Golf would like to run after him, and he wants you to come along.",
    you("no-thank-you", "Tell him:"),
  ],
);

const whenItIsHot = ["Everybody asks this here when it is hot. And this bottle is for him."];

const ticketMan = (line: Says) => seen(line, "A man", "he sells tickets");
const waterSeller = (line: Says) => seen(line, "A woman", "she sells water");

const onHisBench = at("bus-station", "helmet", "box");

const whereAreYouFrom = [
  quote(says.driver("thank-you#1"), "“Thank you!” he says, and he drinks."),
  says.driver(["where-from", "my-name-sam#2"]),
  orBriefly(
    "The whole street knows it, and so does he. But he has never asked you himself.",
    "He has never asked you this himself.",
  ),
  firstOf([needed(you("from-uk"))], [go("Tell him")]),
] as const;

const wantToGo = says.driver("core-want-to-go-but-cant", "“I want to go, but I can't,” he says.");
const heLooksAtTheRoad = [
  wantToGo,
  large("Perhaps he means your country."),
  "He looks at the road where the bus has gone. Then he takes the box and drives you home.",
] as const;

const heWaitsForYourLine = "He says nothing.";
const forHim = { asks: "So say it for him:", why: heWaitsForYourLine };
const toTheMarket = (line: You) => meaning({ "where-off-to#2": "To the market." }, line);

const aSmallHelmet = meaning(
  { "yes-i-have#1": "Do you like it?" },
  says.driver("yes-i-have#1", "“Do you like it?” he asks."),
);

const nobodyHasSeenIt =
  "Nobody at the corner has ever seen it. He looks at the helmet, and then at you.";

const tomorrowTheWholeStreet = "Tomorrow the whole street eats together.";
const porkLeg = [
  meaning({ "order-khao-kha-moo": "Pork leg on rice." }, says.cook("order-khao-kha-moo")),
  `${tomorrowTheWholeStreet} Bpâa Noi has written down pork leg for you, and that takes a whole night to cook!`,
] as const;

const whatSheWroteDown = when(firstDinner, {
  "khao-kha-moo": [
    meaning({ "order-som-tam": "Papaya salad." }, says.cook("order-som-tam")),
    `${tomorrowTheWholeStreet} Bpâa Noi has written down papaya salad for you, and you never take that!`,
  ],
  unknown: porkLeg,
  other: porkLeg,
});

const tellHerQuickly = { asks: "Tell her quickly:" };
const friedRice = [
  "You want to bring fried rice.",
  answer("order-khao-pad-chicken", tellHerQuickly),
] as const;

const dictated = [
  whatSheWroteDown,
  when(firstDinner, {
    nothing: friedRice,
    unknown: friedRice,
    other: [
      told`You want to bring ${word(firstDinner, "fried rice")}.`,
      answer(lineOf(firstDinner, "order-khao-pad-chicken"), tellHerQuickly),
    ],
  }),
];

const herList = (dish: WordOf | string) => [
  told`Her list for tomorrow: “Boxer: chicken. Iced coffee: ice. Not spicy: ${dish}.”`,
];
const withFriedRice = herList("fried rice");

const withWhatYouTakeMost = when(firstDinner, {
  nothing: withFriedRice,
  unknown: withFriedRice,
  other: herList(word(firstDinner, "fried rice")),
});

const hotAtNoon = ifSaid("so-hot-today", {
  said: [],
  never: [
    "Even the wall at the stall is warm, and Bpâa Noi stands at the fire.",
    needed(you("so-hot-today")),
    says.cook("so-hot-today#1"),
    go("Stand in the shade"),
  ],
});

const reallyLikeIt = ["like-it-a-lot", "do-you-like-thailand#2"] as const;
const isItGood = (line: You) =>
  meaning({ "so-full#2": "Is it good?", "core-is-it-good": "Is it good?" }, line);
const asksForARating = ["so-full#2", "core-is-it-good"] as const;

const halfASpoon = [
  large("Half a spoon."),
  "You took three. And they ate it all the same.",
  go("Look at the spoon"),
] as const;

const atTheNextRedLight = "The next day he drives you home from work, and the light is red.";

const underTheString = "Under the string there is a bus ticket.";

const comeAndEat = [
  at("motorbike", "box-with-ticket"),
  says.driver("not-yet-hungry#1"),
  "He doesn't stop at your door. He stops in front of the stall and gets off his motorbike.",
  large("Beside it stands the brown box."),
  underTheString,
  go("Sit down"),
] as const;

const toYourDoor = (reply: Says) =>
  [
    at("motorbike", "box-with-ticket"),
    reply,
    "He drives you to your door, and there he takes off his helmet.",
    large("Beside him stands the brown box."),
    underTheString,
    go("Good night"),
  ] as const;

const hungryNow = ["core-hungry-already", "not-yet-hungry"] as const;

const forTwo = ["Say it loud enough for two."];

const trueToday = chooseLine(
  "true-today",
  "What is true today?",
  { hungry: "core-hungry-already", tired: "core-tired-want-to-rest", good: "im-good" },
  { offers: "every", before: { hungry: forTwo, tired: forTwo, good: forTwo } },
);

const trueWithoutCoreLines: typeof trueToday = {
  ...trueToday,
  offers: "all",
  options: { hungry: "not-yet-hungry", tired: "im-sleepy", good: "im-good" },
};

export const thirdWeek: readonly EveningScript[] = [
  {
    evening: 18,
    place: "dinner",
    tellsOf: ["dish"],
    today: {
      place: "motorbike",
      last: "At night Lung Chai tells his motorbike everything, and at four tables they all listen.",
      question: "Does he know that everybody hears him?",
    },
    notTonight: aboutAMeal,
    whole: [
      atTheTable,
      lengths({
        short: [],
        long: [],
        withoutNew: [
          says.cook("eat-here#2"),
          "The next evening one chair is still free, at one of the four tables.",
          listenFirst("thank-you"),
        ],
      }),
      says.driver("help-me#1"),
      "You sit at one of the four tables this evening. Lung Chai is telling his motorbike what you had for lunch. Then your spoon falls, and at four tables nobody breathes.",
      lengths({
        short: [large("He turns round and looks at you.")],
        long: [large("He turns round.")],
      }),
      go("Look at the others"),
      fromThreeMinutes(
        meaning(meNeither, says.cook("dont-know")),
        quote(says.landlady("dont-know"), "“I don't know, either,” says your landlady."),
        quote(says.golf("dont-know"), "“I don't know, either,” says Golf."),
        large("Now he looks at you."),
        go("Say something"),
      ),
      inTheEvening(at("motorbike")),
      "Nobody eats, and nobody moves.",
      lengths({
        short: [you("dont-know")],
        long: [meaning(meNeither, you("dont-know"))],
        withoutNew: [you("dont-know")],
      }),
      says.driver("dont-know#1"),
      large("He turns back to his motorbike and goes on."),
      "He really thinks that this is a whisper.",
      go("Go on eating"),
      atTheTable,
      lengths({
        short: [
          "And the cards? They all knew that it was Lung Chai, and nobody wanted to write it down.",
          ...theyAllKnew,
        ],
        long: [
          inSixMinutes(
            "Bpâa Noi bends down to you and says something. Her whisper is a real one, and you hear nothing at all.",
            you("sorry-what"),
          ),
          says.cook("dont-let-him-know", "“Don't let him find out!” says Bpâa Noi, very quietly."),
          "Twice she has wanted to tell him.",
          large("Both times she only asked him if he would like more rice."),
        ],
        withoutNew: [
          says.cook("dont-let-him-know", "“Don't let him find out!” says Bpâa Noi, very quietly."),
          "Twice she has wanted to tell him.",
          large("Both times she only asked him if he would like more rice."),
        ],
      }),
      go("Eat your rice"),
      beat("comes-back"),
      returnsWith("cook"),
      beat("stays-open"),
      lengths({
        short: [],
        long: [
          at("door"),
          firstOf(
            [
              says.golf("sorry"),
              hisOwnCard,
              answer("why", { asks: "Ask him why:", why: "You want to know the reason." }),
            ],
            askedForTheReason,
          ),
          "They all knew that it was Lung Chai, and nobody wanted to write it down.",
          ...theyAllKnew,
          go("Look at Golf"),
          "You were new here, and he hoped that you would laugh about it one day. He is still waiting.",
          you("no-worries"),
          says.golf("thank-you#1"),
          large("He folds the card and pushes it under your door."),
          "Your door has banged in the wind for weeks. Now it doesn't.",
          go("Shut the door"),
        ],
        withoutNew: [
          at("door"),
          ...askedForTheReason,
          "They all knew that it was Lung Chai, and nobody wanted to write it down.",
          ...theyAllKnew,
          "Golf hoped that you would laugh about it one day.",
          go("Laugh with him"),
        ],
      }),
    ],
    opens: {
      question: "So who told him about your banana?",
      recap: "Lung Chai thinks that he whispers, and at four tables nobody tells him.",
      done: "If you want the whole street to know something, you tell Lung Chai.",
      keepsQuiet: ["ploy"],
    },
    gecko: "He told them everything in eleven minutes. I need that for one moth.",
  },
  {
    evening: 19,
    place: "desk",
    today: {
      last: "On your first day your lunch was a banana. In the evening a woman on the stairs already knew it, because Lung Chai knew it.",
      question: "Who told him?",
    },
    whole: [
      ...bananaOnYourDesk,
      lengths({
        short: [ifSaid("no-worries", { said: [notAngry], never: [go("Why on purpose?")] })],
        long: [notAngry],
        withoutNew: [go("Why on purpose?")],
      }),
      "You were new, and a banana was all that you had. Ploy can't cook.",
      large("So she told a motorbike."),
      "Since then nobody in this street has let you go hungry.",
      go("Look at the banana"),
      lengths({
        short: [],
        long: nobodyThankedHer(you("thank-you-so-much")),
        withoutNew: nobodyThankedHer(listenFirst("thank-you")),
      }),
      large("“And now you,” she says."),
      "Ride home with him, and say one line at the red light. The street does the rest.",
      go("Go to the corner"),
      at("motorbike"),
      lengths({
        short: [],
        long: [
          says.driver("help-me#1"),
          "Lung Chai holds out a helmet to you. In his other hand he still has your spoon.",
          answer("dont-know", {
            asks: "He mustn't find out. So you know nothing:",
            why: "Bpâa Noi said: he mustn't find out.",
          }),
        ],
        withoutNew: [],
      }),
      beat("comes-back"),
      returnsWith("driver"),
      beat("your-day"),
      at("traffic"),
      says.driver("hows-it-going"),
      "The light is red, and the whole road smells of fried chicken. Under him his motorbike is listening.",
      aLineForTheStreet,
      lengths({
        short: [],
        long: [
          says.driver("sorry-what"),
          orBriefly(
            "He has had engines around him for forty years. And his motorbike is a little deaf, too.",
            "Forty years of engines. And his motorbike is a little deaf, too.",
          ),
          answer(lineOf(toldTheStreet, "so-hot-today"), {
            asks: "Once more, and loud enough for two:",
          }),
          when(toldTheStreet, {
            heat: [says.driver("so-hot-today#1")],
            learn: [says.driver("learning-thai#2")],
            food: [says.driver("im-good#1")],
            unknown: [says.driver("so-hot-today#1")],
          }),
          large("The light turns green."),
          "He says nothing more, all the way home.",
          go("Good night"),
        ],
        withoutNew: [],
      }),
      beat("stays-open"),
      inTheEvening(at("motorbike")),
      "Down at the corner an engine goes off. Then somebody whispers, very loudly.",
      when(toldTheStreet, {
        heat: wordForWord(says.driver("so-hot-today")),
        learn: [
          "“And our neighbour?” asks Bpâa Noi.",
          atTheCorner(
            meaning(
              { "learning-thai": "Our neighbour is learning Thai." },
              says.driver("learning-thai"),
            ),
          ),
          large("Your window is open. And there it is."),
        ],
        food: wordForWord(says.driver(["core-food-here-is-delicious", "really-really-delicious"])),
        unknown: wordForWord(says.driver("so-hot-today")),
      }),
      "Your line has arrived at four tables.",
      go("Shut the window"),
    ],
    opens: {
      question: "And what will they do about it?",
      recap: "You told Lung Chai one line at the red light, and at night four tables heard it.",
      done: "By tomorrow morning the whole street knows it.",
    },
    gecko: "You wanted to go to bed. I have watched that for two hours.",
  },
  {
    evening: 20,
    place: "door",
    ability: { line: "no-thank-you", words: "Tomorrow you say no, and you stay polite." },
    today: {
      last: "You told Lung Chai one line at the red light, and at night four tables heard it:",
      said: toldTheStreet,
      question: "What does the street do about it?",
    },
    whole: [
      lengths({
        short: [
          afterYourLine({
            heat: [
              at("door", "fan"),
              says.golf("yes-please#2"),
              "It is seven in the morning, and not hot at all yet.",
              large("Golf has brought you his fan."),
              "He has only one.",
            ],
            learn: [at("door", "book"), says.golf("yes-please#2"), firstSchoolBook],
            food: [at("door", "pot"), says.golf("yes-please#2"), riceInHisOnlyPot],
          }),
          go("Take it in"),
        ],
        long: [
          afterYourLine({
            heat: [
              at("door", "fan"),
              says.golf("yes-please#2"),
              "It is seven in the morning, and not hot at all yet. Golf has brought you his fan, and he has only one.",
              aBigThankYou("It is his only one."),
            ],
            learn: [
              at("door", "book"),
              says.golf("yes-please#2"),
              firstSchoolBook,
              aBigThankYou("It is his first one."),
            ],
            food: [
              at("door", "pot"),
              says.golf("yes-please#2"),
              riceInHisOnlyPot,
              aBigThankYou("It is his only one."),
            ],
          }),
        ],
      }),
      beat("comes-back"),
      at("stall"),
      returnsWith("cook"),
      beat("answer"),
      afterYourLine({
        heat: [
          at("door", "ice-bucket"),
          iceToo,
          orBriefly(
            "Your landlady has carried a whole bucket of ice up the stairs, and now she waits.",
            "She has carried a bucket of ice up the stairs.",
          ),
          you("no-thank-you"),
          says.landlady("no-thank-you#1"),
          ...moreAndMore,
        ],
        learn: [
          at("door"),
          lessons,
          orBriefly(
            "Your landlady means every evening, from seven to eleven, and she already has a pencil behind her ear.",
            "She means every evening, from seven to eleven.",
          ),
          you("no-thank-you"),
          says.landlady("no-thank-you#1"),
          large("In the evening at seven she sits in front of your door."),
          onlyGoodManners,
          go("Let her in"),
        ],
        food: [
          at("door"),
          says.landlady("delicious#2"),
          orBriefly(
            "Your landlady gives you a full plate. In her other hand she holds the next one, and she waits.",
            "She gives you a plate, and holds the next one.",
          ),
          you("no-thank-you"),
          at("door", "two-plates"),
          says.landlady("no-thank-you#1"),
          large("She puts both plates down in front of your door."),
          onlyGoodManners,
          go("Carry them in"),
        ],
      }),
      inSixMinutes(alsoAtTheStall),
      beat("you-ask"),
      lengths({
        short: [],
        long: [
          afterYourLine({
            heat: [
              at("door", "fan"),
              says.golf("so-hot-today"),
              orBriefly(
                "In the evening Golf sits on the stairs. His room has no fan now, so you bring it back.",
                "Golf has no fan now, so you bring it back.",
              ),
              you("yes-please#2"),
            ],
            learn: [
              at("door", "book"),
              says.golf(["core-cant-remember", "dont-know"]),
              orBriefly(
                "After your lesson Golf sits on the stairs. He says page nine from memory, and then he stops. You have his book.",
                "He says page nine, and stops. You have his book.",
              ),
              you("yes-please#2"),
            ],
            food: [
              at("door", "pot"),
              says.golf(hungryNow),
              orBriefly(
                "In the evening Golf sits on the stairs. You bring back his pot, and now there is rice from you in it.",
                "You bring back his pot, with rice from you in it.",
              ),
              you("yes-please#2"),
            ],
          }),
          ...hisOwnLine,
        ],
        withoutNew: [],
      }),
      beat("stays-open"),
      afterYourLine({
        heat: [
          at("door", "four-fans"),
          large("The next morning four fans stand in front of your door."),
        ],
        learn: [
          at("door", "four-books"),
          large("The next morning four school books stand in front of your door."),
        ],
        food: [
          at("door", "four-pots"),
          large("The next morning four pots of rice stand in front of your door."),
        ],
      }),
      "One of them is Golf's. They all say how polite you are.",
      go("Count them again"),
    ],
    opens: {
      question: "How do you stop that?",
      recap: "You said no to everybody, and the next morning they brought you four times as much.",
      done: "You were polite to everybody, and now you have four.",
    },
    gecko: "Somebody closed the window. I was half out. We don't talk about which half.",
  },
  {
    evening: 21,
    place: "door",
    ability: { line: "im-good", words: "Tomorrow you say that you need nothing." },
    today: {
      things: thingsAfter(toldTheStreet, {
        heat: ["four-fans"],
        learn: ["four-books"],
        food: ["four-pots"],
        unknown: ["four-fans"],
      }),
      last: "The more polite you are, the more they bring you.",
      question: "How do you stop that?",
    },
    whole: [
      lengths({
        short: [],
        long: [
          afterYourLine({
            heat: [
              at("door", "four-fans"),
              iceToo,
              "Your landlady is at the door again. This time the bucket is bigger.",
              stillPolite,
            ],
            learn: [
              at("door", "four-books"),
              lessons,
              "Your landlady is at the door again. This time it is seven in the morning.",
              stillPolite,
            ],
            food: [
              at("door", "four-pots"),
              says.landlady("delicious#2"),
              "Your landlady is at the door again. She gives you a plate, and there are three more behind her.",
              stillPolite,
            ],
          }),
        ],
        withoutNew: [],
      }),
      at("desk"),
      says.ploy("so-hot-today#2"),
      lengths({
        short: [
          "You ask Ploy. Yesterday she wanted her umbrellas back, and at the red light she said this.",
        ],
        long: [
          "At work you ask Ploy. She has lent out all her umbrellas, and yesterday she wanted them back. So at the red light she said only this.",
        ],
      }),
      large("Nothing else."),
      go("And did it work?"),
      at("umbrellas"),
      says.ploy("yes-i-like-it#2"),
      "The whole street thought: then Ploy needs her umbrellas.",
      large("This morning they are all back."),
      lengths({
        short: [
          "So you don't need a no. You need a line that makes them all calm.",
          go("Ride home"),
        ],
        long: [aCalmStreet, go("Ride home")],
        longest: [
          aCalmStreet,
          go("Take one, too"),
          says.ploy("how-much#2"),
          orBriefly(
            "You get an umbrella, too. But first you choose a small key ring for it, so that it finds its way home.",
            "For your umbrella you choose a key ring, so that it finds its way home.",
          ),
          you("have-this-one"),
          says.ploy("yes-please#2"),
          large("Of course it is only lent."),
          "She has forgotten it before you are at the door.",
          go("Ride home"),
        ],
      }),
      beat("comes-back"),
      at("motorbike"),
      returnsWith("driver"),
      beat("you-ask"),
      at("traffic"),
      says.driver("hows-it-going"),
      orBriefly(
        "His phone rings, and he lets it ring. Tonight four tables hear how you sound, so smile.",
        "Tonight four tables hear how you sound, so smile.",
      ),
      you("im-good"),
      inTheEvening(at("motorbike")),
      quote(says.driver("im-good#1"), "“Good to hear!” he said, and nothing more."),
      "Now it is ten at night, and Bpâa Noi asks him how you are.",
      meaning({ "im-good": "Our neighbour is good." }, says.driver("im-good")),
      large("Four tables hear that you are good."),
      "Bpâa Noi puts the lid on the pot.",
      go("Good night"),
      at("door"),
      large("The next morning nobody stands at your door."),
      afterYourLine({
        heat: ["All the fans have gone home. Behind the wall Golf's is humming."],
        learn: ["All the books have gone home. Behind the wall Golf is reading page ten aloud."],
        food: ["All the pots have gone home. Behind the wall Golf is cooking rice."],
      }),
      go("Listen for a moment"),
      lengths({ short: [], long: reallyHungry, withoutNew: reallyHungry }),
      beat("stays-open"),
      at("motorbike"),
      "Now Lung Chai takes his phone, and you hear a woman laugh. You have never heard him on the phone before.",
      illGoTomorrow,
      large("Bpâa Noi turns down the fire."),
      "But he puts the phone away, and that was all.",
      go("Go home"),
    ],
    opens: {
      question: "Where does Lung Chai want to go?",
      recap: "“I'll go tomorrow,” said Lung Chai on the phone, and he didn't say where.",
      done: "Your hall is empty, and everybody knows that you are good.",
      keepsQuiet: ["driver"],
    },
    gecko: "You came home, put down your bag and said: “Right.” Then nothing happened.",
  },
  {
    evening: 22,
    place: "motorbike",
    ability: { line: "where-off-to", words: "Tomorrow you ask a driver where he is going." },
    today: {
      last: "“I'll go tomorrow,” said Lung Chai on the phone. Tomorrow is today.",
      question: "Where does he want to go?",
    },
    whole: [
      says.cook("where-off-to"),
      "In the morning Lung Chai cleans his helmet. Bpâa Noi asks him.",
      quote(says.landlady("where-off-to"), "Your landlady asks him."),
      quote(says.golf("where-off-to"), "Golf asks him."),
      large("He only laughs."),
      go("Why do they ask him?"),
      at("stall"),
      "Here it is only a hello. But when they ask him, they really want to know.",
      large("They all know where he wants to go."),
      "He told his motorbike, long before you came. So nobody may say it. They can only ask him, every day, until he says it himself.",
      go("Look at him"),
      beat("comes-back"),
      returnsWith("cook"),
      beat("you-ask"),
      at("motorbike", "box"),
      "Today a brown box stands beside him, tied with a string. You have never asked him. Now they all look at you.",
      answer("where-off-to", {
        asks: "What do you ask him?",
        why: "Everybody here asks it, only you never did.",
      }),
      says.driver("where-off-to#2"),
      "Nobody breathes. A spoon falls into a pot.",
      large("It is the first time that he gives an answer."),
      "And he gives it to you.",
      go("Say nothing"),
      lengths({ short: [], long: [beat("your-day"), goingToday], withoutNew: [] }),
      beat("stays-open"),
      at("traffic"),
      "The engine thinks about it first. Then it starts, and you all watch him go.",
      large("The market is on the left. He turns right."),
      "Nobody at the corner says a word about it.",
      lengths({
        short: [go("Go your own way")],
        long: [go("Go your own way")],
        longest: [go("Look at Golf"), golfWantsToRun],
      }),
    ],
    opens: {
      question: "Where is he going with that box?",
      recap: "“I'm going to the market,” said Lung Chai. Then he turned right, with a brown box.",
      done: "You have asked him, and he has gone.",
      keepsQuiet: ["driver"],
    },
    gecko: "Somebody walks about upstairs all evening. He has never arrived.",
  },
  {
    evening: 23,
    place: "bus-station",
    ability: { line: "bottle-of-water", words: "Tomorrow you buy a bottle of water." },
    today: {
      place: "traffic",
      last: "“I'm going to the market,” said Lung Chai. Then he turned right, with a brown box.",
      question: "Where did he go?",
    },
    whole: [
      at("bus-station", "bus", "helmet", "box"),
      "Today he turned right again. After work you come past the bus station, and there he sits, with the box beside him.",
      large("The bus leaves. He stays where he is."),
      lengths({
        short: [go("Buy some water for him")],
        long: [go("Look for some water")],
        longest: [
          go("Go in"),
          at("bus-station", "bus", "helmet", "box"),
          ticketMan(says.somebody("im-lost#1")),
          orBriefly(
            "You sit down, but this bench is only for people with a ticket.",
            "This bench is only for people with a ticket.",
          ),
          firstOf(
            [you("core-waiting-for-friend")],
            ["He asks if you want one.", you("no-thank-you")],
          ),
          onHisBench,
          ticketMan(says.somebody("dont-know#1")),
          large("So you may sit there. He knows your friend."),
          "“That one comes often,” he says. “He never gets on.”",
          go("Look for some water"),
        ],
      }),
      onHisBench,
      waterSeller(says.seller("not-yet-hungry#2")),
      "There is no shade on his bench.",
      needed(you("bottle-of-water")),
      lengths({
        short: [],
        long: [
          waterSeller(says.seller("bottle-of-water#2")),
          when(toldTheStreet, {
            heat: [
              "You know this question from your landlady and her bucket. But this bottle is for him.",
            ],
            learn: whenItIsHot,
            food: whenItIsHot,
            unknown: whenItIsHot,
          }),
          answer("yes-please", { asks: "Say yes for him:", why: "He will like it cold." }),
        ],
        withoutNew: [],
      }),
      lengths({
        short: [],
        long: [
          ...holdOutTheBottle(
            answer("yes-please#2", {
              asks: "Two syllables are enough:",
              why: "You give it to him.",
            }),
          ),
          ...whereAreYouFrom,
        ],
        withoutNew: [...holdOutTheBottle(listenFirst("yes-please#2")), ...whereAreYouFrom],
      }),
      onHisBench,
      lengths({
        short: [
          "You sit down beside him and give him the bottle. He drinks.",
          wantToGo,
          large("He looks at the road where the bus has gone."),
          "Then he takes the box and drives you home.",
        ],
        long: heLooksAtTheRoad,
        withoutNew: heLooksAtTheRoad,
      }),
      go("Ride home with him"),
      beat("you-ask"),
      at("motorbike", "box"),
      "At the corner Bpâa Noi looks at the box, and then at him. Everybody waits, and he says nothing.",
      lengths({
        short: [toTheMarket(answer("where-off-to#2", forHim))],
        long: [toTheMarket(answer("where-off-to#2", forHim))],
        withoutNew: [toTheMarket(listenFirst("where-off-to#2"))],
      }),
      meaning({ "eaten-already#2": "That's good, then." }, says.cook("eaten-already#2")),
      large("She knows better, and she nods."),
      "Nobody asks what he bought there.",
      go("Sit down at the stall"),
      beat("comes-back"),
      at("stall"),
      returnsWith("cook"),
      beat("stays-open"),
      fromThreeMinutes(
        at("motorbike", "box"),
        firstOf(
          [
            says.driver("core-dont-have-to-pay"),
            "Later you hold out the money for the ride.",
            large("He says it very quietly."),
          ],
          [
            "Later you hold out the money for the ride.",
            large("He doesn't take it, and he says it very quietly."),
          ],
        ),
        "So he can whisper after all.",
        go("Go upstairs"),
      ),
      inOneMinute(
        closing(
          "He didn't take any money for the ride. And the whole corner knows that it wasn't the market.",
        ),
      ),
    ],
    opens: {
      question: "What is in the box?",
      recap:
        "Lung Chai sat at the bus station with a brown box, and you told them all: To the market.",
      done: "The whole corner knows that it wasn't the market.",
      keepsQuiet: ["driver"],
    },
    gecko: "You sleep lying down. I didn't want to say anything.",
  },
  {
    evening: 24,
    place: "motorbike",
    ability: { line: "im-off-see-you", words: "Tomorrow you say goodbye." },
    today: {
      things: ["box"],
      last: "At the corner you said it for him: To the market. Lung Chai didn't take any money for the ride.",
      question: "What is in the box?",
    },
    notTonight: eatenAlready,
    whole: [
      at("motorbike", "box-open"),
      lengths({
        short: ["It is early, and nobody else is at the corner. Lung Chai opens the box for you."],
        long: [
          "It is early, and nobody else is at the corner. Lung Chai looks to the left and to the right. Then he opens the box, and lets you look in.",
        ],
      }),
      large("A helmet. Yellow like his own, but very small."),
      go("Look at it"),
      aSmallHelmet,
      nobodyHasSeenIt,
      lengths({
        short: [ifSaid(reallyLikeIt, { said: [you(reallyLikeIt)], never: [go("Nod")] })],
        long: [answer(reallyLikeIt, { asks: "He really wants to know:", why: "You really do." })],
        withoutNew: [listenFirst(reallyLikeIt)],
      }),
      at("motorbike", "box-open"),
      "His phone rings. He looks at it, and then he looks at you. This call isn't for you.",
      needed(you("im-off-see-you")),
      quote(
        says.driver("im-off-see-you#2"),
        "“See you!” he says, and he waits until you have gone ten steps. But you know how loud he is.",
      ),
      illGoTomorrow,
      fromThreeMinutes(
        large("You know this line. He said it three days ago, too."),
        "And you still don't know who the helmet is for.",
      ),
      go("Go on"),
      beat("comes-back"),
      at("stall"),
      returnsWith("cook"),
      lengths({ short: [], long: [hotAtNoon], withoutNew: [hotAtNoon] }),
      beat("your-day"),
      lengths({
        short: dictated,
        long: [
          whatSheWroteDown,
          whatYouBring,
          when(whatYouBring, {
            "khao-kha-moo": ["And so you cook all night."],
            unknown: [],
          }),
        ],
        withoutNew: dictated,
      }),
      beat("stays-open"),
      at("dinner"),
      says.cook("not-yet-hungry#1"),
      lengths({
        short: [withWhatYouTakeMost],
        long: herList(word(whatYouBring, "something else")),
        withoutNew: [withWhatYouTakeMost],
      }),
      large("“Not spicy” is you."),
      orBriefly(
        "On her lists nobody has a name. And now your lunch is ready.",
        "And now your lunch is ready.",
      ),
      go("Eat, and then buy some pies"),
      inSixMinutes(
        at("market"),
        firstOf(
          [
            says.seller("how-much#2"),
            orBriefly(
              "You want to bring something sweet, too. The seller has three kinds of pies, and you can't decide.",
              "There are three kinds of pies, and you can't decide.",
            ),
            you("core-take-all"),
          ],
          [
            says.seller("how-much#2"),
            "You want to bring something sweet, too. The seller has three kinds of pies.",
            you("have-this-one"),
          ],
        ),
        says.seller("takeaway#1"),
        large("She calls her sister to come and look at you."),
        "By tonight you have bought the whole market.",
        go("Go home"),
      ),
    ],
    opens: {
      question: "Who is the small helmet for?",
      recap: "In the brown box there is a very small helmet, and Lung Chai showed it only to you.",
      done: "Tomorrow a whole street eats what you cook. But that isn't what you think about.",
      keepsQuiet: ["driver"],
    },
    gecko: "Somebody measured me once. With a shoe.",
  },
  {
    evening: 25,
    place: "dinner",
    tellsOf: ["dish", "meal"],
    today: {
      last: "What you cooked is ready. At the corner they have pushed all four tables together.",
      question: "Will they like it?",
    },
    notTonight: aboutAMeal,
    whole: [bigTalkHere(shortDinner)],
    opens: {
      question: "So how was it?",
      recap: "They ate everything on the table, and they talked about the weather all evening.",
      keepsQuiet: ["cook"],
    },
    gecko: "I have read your shampoo twice. The end is weak.",
  },
  {
    evening: 26,
    place: "desk",
    ability: { line: "core-hungry-already", words: "Tomorrow you say that you are hungry." },
    today: {
      place: "dinner",
      last: "They ate everything on the table, and they talked about the weather all evening.",
      question: "How was it?",
    },
    notTonight: aboutAMeal,
    whole: [
      at("desk", "lunch-open"),
      orBriefly(
        "You cooked far too much, and some of it was still at home. Now Ploy has it in her lunch box, and she takes a big spoon. Between friends no polite word is needed.",
        "Some of it was still at home. Now Ploy has it in her lunch box, and she takes a big spoon.",
      ),
      firstOf([needed(isItGood(you(asksForARating)))], [go("Ask her how it is")]),
      says.ploy("so-hot-today"),
      large("In this office it is as cold as in a fridge."),
      "She drinks all of her water, and then she eats her ice.",
      lengths({
        short: [go("Ask Bpâa Noi")],
        long: [
          go("Ask somebody else"),
          at("boxing"),
          "In the evening it rains. You have one more bowl of it at home, and Golf eats that on the stairs. He must know it.",
          firstOf(
            [
              isItGood(
                answer(asksForARating, {
                  asks: "Ask him the same:",
                  why: "Golf says everything that he thinks.",
                }),
              ),
            ],
            [go("Ask him the same")],
          ),
          says.golf("so-hot-today"),
          large("It has rained since noon."),
          "He says it, and he looks at your water.",
          go("Go to the stall"),
        ],
      }),
      at("salt"),
      firstOf(
        [
          says.cook("core-do-it-like-this"),
          orBriefly(
            "You were the first who told Bpâa Noi the truth about her soup. She doesn't talk about the weather. She shows you how much salt she takes.",
            "You told Bpâa Noi the truth about her soup. So she shows you how much salt she takes.",
          ),
          ...halfASpoon,
        ],
        [
          "You were the first who told Bpâa Noi the truth about her soup. She doesn't talk about the weather, and she doesn't say a word. She shows you how much salt she takes.",
          ...halfASpoon,
        ],
      ),
      inSixMinutes(
        at("dinner"),
        firstOf(
          [
            says.cook("core-try-this-one"),
            orBriefly(
              "Then you cook it once more together, with half a spoon. Now two plates stand side by side.",
              "You cook it once more, with half a spoon.",
            ),
            you("core-one-is-better"),
          ],
          [
            says.cook("yes-please#2"),
            "Then she cooks it once more, with you, and with half a spoon.",
            you("delicious"),
          ],
        ),
        at("stall"),
        says.cook("thank-you-so-much#1"),
        "You thank her.",
        large("For a soup and a spoon of salt you are even now."),
        go("Stay a little"),
      ),
      inSixMinutes(
        inTheEvening(at("closed", "three-fans")),
        says.driver("help-me#1"),
        orBriefly(
          "You all told Lung Chai how hot it is. So now everybody in the street has a fan from somebody else. He looks at them, and then at you.",
          "You all told Lung Chai how hot it is. So now everybody has somebody else's fan. He looks at you.",
        ),
        answer("dont-know", {
          asks: "And what do you know about it?",
          why: "He mustn't find out.",
        }),
      ),
      beat("comes-back"),
      at("motorbike"),
      returnsWith("driver"),
      beat("your-day"),
      at("traffic"),
      lengths({
        short: [
          firstOf(
            [says.driver("hows-it-going"), atTheNextRedLight, you("core-hungry-already")],
            [says.driver("eaten-yet"), atTheNextRedLight, you("not-yet-hungry")],
          ),
          ...comeAndEat,
        ],
        long: [
          firstOf(
            [says.driver("hows-it-going"), atTheNextRedLight, trueToday],
            [says.driver("eaten-yet"), atTheNextRedLight, trueWithoutCoreLines],
          ),
          when(trueToday, {
            hungry: comeAndEat,
            tired: toYourDoor(says.driver("im-sleepy#1", "“Go home and rest,” he says.")),
            good: toYourDoor(says.driver("im-good#1")),
            unknown: comeAndEat,
          }),
        ],
      }),
    ],
    opens: {
      question: "Who is waiting for it?",
      recap: "There is a bus ticket under the string of Lung Chai's brown box.",
      done: "Half a spoon of salt. And a small helmet has a bus ticket now.",
      keepsQuiet: ["driver"],
    },
    gecko: "The lamp went out. I thought: that's it, then. It came back on. Nobody has apologised.",
  },
];

interface AfterYourLine {
  readonly heat: Turns;
  readonly learn: Turns;
  readonly food: Turns;
}

function afterYourLine(ways: AfterYourLine): When {
  return when(toldTheStreet, { ...ways, unknown: ways.heat });
}

function nobodyThankedHer(line: You): Turns {
  return [
    "Ploy looks into her ice. In all these days nobody has thanked her for it, because nobody knew it.",
    line,
    says.ploy("thank-you-so-much#1"),
  ];
}

function atTheCorner(line: Says): Says {
  return seen(line, "Lung Chai", "down at the corner");
}

function wordForWord(line: Says): Turns {
  return [atTheCorner(line), large("Your window is open. And there it is, word for word.")];
}

function holdOutTheBottle(line: You): Turns {
  return [
    onHisBench,
    "You sit down on the bench, and the box stands between you. You hold out the bottle.",
    line,
  ];
}
