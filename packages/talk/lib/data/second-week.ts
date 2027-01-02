import {
  answer,
  at,
  beat,
  bigTalkHere,
  closing,
  dayQuestion,
  extra,
  firstOf,
  go,
  ifRecorded,
  ifSaid,
  inTheEvening,
  large,
  lengths,
  lineOf,
  listenFirst,
  meaning,
  mistaken,
  needed,
  quote,
  remember,
  returnsHere,
  returnsWith,
  says,
  seen,
  told,
  when,
  withEnglish,
  word,
  you,
  type DayQuestion,
  type EveningScript,
  type Turns,
  type You,
} from "../script.ts";
import { dinnerForTheDriver, firstDinner } from "./day-questions.ts";
import {
  aboutAMeal,
  alreadyFull,
  eatenAlready,
  deliciousButSpicy,
  envelope,
  fromThreeMinutes,
  inOneMinute,
  inSixMinutes,
  itsNothing,
  notYet,
  saidNothing,
  toldGolf,
} from "./story-parts.ts";

const boxIsStillFull = "It is late, and his box from the stall is still full.";

const lateRide = inTheEvening(at("traffic", "food-box"));

const freeTonight = dayQuestion("evening", {
  about: "plans",
  asks: [
    says.golf("free-tonight", "“Are you free tonight?” asks Golf."),
    "Golf sits on the stairs with an ice pack on his leg. He asks everybody who comes by.",
  ],
  answers: {
    free: { words: "I'm free.", say: "free-tonight#1", after: [] },
    busy: {
      words: "I'm not free.",
      say: ["core-not-free-today", "free-tonight#2"],
      after: [],
    },
  },
  after: [],
});

const heLovesNews = "He would love to hear some news, and you have some.";

const itsNothingFromTheCook = meaning(
  { "why#2": "It's nothing." },
  says.cook("why#2", "“It's nothing,” she says."),
);

const noNews = [
  says.golf("im-bored", "“I'm bored,” says Golf."),
  "In the morning Golf is at the corner. He is on the phone, and he has no news for anybody.",
  large("Lung Chai looks at his helmet. Then he looks at you."),
  "So nobody knows it.",
  go("Good morning"),
] as const;

const aGeckoInYourRoom = [
  "While she is here, there is one more thing. It sits over your door.",
  you("gecko-in-my-room"),
  says.landlady("gecko-in-my-room#1"),
  large("She says good evening to it."),
  "They have known each other for years.",
  go("Go and eat"),
] as const;

const theBestPot = [
  "At the stall you point at the pot that smells best.",
  you("have-this-one"),
] as const;

const somebodyHasPaid = [
  meaning(
    { "paid-already": "It's paid already." },
    says.cook(["core-dont-have-to-pay", "paid-already"], "“It's paid already,” she says."),
  ),
  "You have eaten, and you put your money on the table. She pushes it back.",
  large("Somebody has paid for you."),
  "It wasn't her.",
] as const;

const sheKnowsWho = large("She never forgets an order. So she knows very well who it was.");

const whoWasIt = [
  go("Who?"),
  at("stall"),
  "You ask who it was.",
  itsNothingFromTheCook,
  sheKnowsWho,
] as const;

const thanks = "thank-you-so-much";

const itWasGolf = [
  says.golf("sorry#2"),
  large("So it was Golf."),
  "He doesn't ask what you mean.",
  go("Go in"),
] as const;

const aWholeTeam = [
  says.golf("think-so-too#1", "“Great!” he says."),
  large("He looks at you as if you were a whole team."),
  go("Go in"),
] as const;

const anySports = dayQuestion("sports", {
  about: "taste",
  asks: [says.golf("play-any-sports"), "He hopes that there are two of you."],
  answers: {
    football: { say: "play-any-sports#1", after: aWholeTeam },
    running: {
      say: "dont-like-running",
      after: [
        says.golf("dont-like-running#1"),
        large("That explains a lot."),
        "He trains every evening.",
        go("Go in"),
      ],
    },
    watching: { say: "play-any-sports#2", after: aWholeTeam },
  },
  after: [go("Go in")],
});

const whereToday = dayQuestion("where-today", {
  about: "day",
  asks: [
    says.landlady(
      ["where-were-you-today", "core-where-go-yesterday"],
      "She wants to know where you have been today.",
    ),
    "Golf's door is open. He likes news.",
  ],
  list: "days",
  answers: {},
  after: [],
});

const butYouDidntAsk = large("But you didn't ask him anything.");

const goingAlready = [
  says.landlady("tired-so-going-home#2", "“Going already?” asks your landlady."),
  "You have brought the suitcase to the stall. It rains, and under the big umbrella they are all very polite to you.",
] as const;

const theyAreAllSure = [
  large("They have seen you with a suitcase, so they are all sure: you are leaving."),
  go("Look at Bpâa Noi"),
] as const;

const aWalk = youWent("I went for a walk", "the walk");
const aFriend = youWent("I went to meet a friend", "the friend");

const areYouLeaving = when(whereToday, {
  market: youWent("I went to the market", "the market"),
  "convenience-store": youWent("I went to the 7-Eleven", "the 7-Eleven"),
  "long-walk": aWalk,
  park: aWalk,
  "shopping-centre": youWent("I went to the shopping centre", "the shops"),
  visit: aFriend,
  "dinner-friends": aFriend,
  "work-desk": youWent("I went to work", "the work"),
  "stayed-home": whatTheyHeard(
    "“At home” can be far away. So this is what became of “I stayed at home”:",
    "Golf remembered one word: “Home.”",
  ),
  other: whatTheyHeard(
    "You told only one person where you had been. He told the others, and they heard only this:",
    "“You are going.”",
  ),
  unknown: [...goingAlready, ...theyAreAllSure],
});

const bananaForTheJourney = [
  at("rain"),
  says.golf("yes-i-like-it#2"),
  large("Golf takes his suitcase back."),
  "There is a banana in it, for the journey.",
] as const;

const ployOnThePhone = [
  go("Answer the phone"),
  seen(says.ploy("im-bored#1"), "Ploy", "on the phone"),
  "Ploy sits at home, and she can't see the street.",
  you("its-raining"),
  seen(says.ploy("its-raining#2"), "Ploy", "on the phone"),
  large("You have a very big one."),
  "And the whole street is under it.",
  go("Wait for the rain to stop"),
] as const;

const lookIntoYourBowl = go("Look into your bowl");

const fourTablesListen = [
  says.guest("three-days#1"),
  "She means your Thai.",
  large("Now four tables are listening."),
  lookIntoYourBowl,
] as const;

const hereForLong = dayQuestion("how-long", {
  about: "memories",
  asks: [says.guest("live-here#2")],
  answers: {
    new: { say: "how-long-here#2", after: fourTablesListen },
    week: { say: "here-a-week", after: fourTablesListen },
    years: { say: "how-long-here#1", after: fourTablesListen },
  },
  after: [],
  quiet: "Just smile",
});

const doYouLiveHere = [
  says.guest(
    ["core-do-you-live-here", "where-do-you-live"],
    "“Oh, do you live here?” asks a guest.",
  ),
  "A woman at the next table has seen your soup, too.",
] as const;

const itWasGood = answer("delicious", { why: "It was good, and that is true as well." });
const onlyTheBut = "The pan stops, and everybody looks up. She has heard only the “but”.";

const andGolf = [
  beat("comes-back"),
  at("boxing"),
  returnsHere,
  beat("stays-open"),
  "“That was spicy for you,” says Golf on the stairs. But he drank two glasses of water.",
  you("and-you", "Ask him:"),
  says.golf("too-spicy", "“It's a bit too spicy,” says Golf."),
  large("He whispers it."),
  "He tells it to you, and not to her.",
  go("Good night"),
] as const;

const bestSoup = [
  large("You try it, and it is the best soup of your life."),
  "She puts a second bowl beside it. And a third.",
  go("Eat"),
] as const;

const foundSomebody = [large("She has found somebody."), go("Go home")] as const;

const whatYouLike = dayQuestion("hobby", {
  about: "taste",
  asks: [
    says.ploy("what-do-you-like-doing"),
    "She is planning the lunch already. Mint will ask her about you.",
  ],
  answers: {
    cooking: {
      say: "what-do-you-like-doing#1",
      after: [
        says.ploy("like-cooking#2"),
        large("She has never cooked anything."),
        "But she likes it.",
        go("Go home"),
      ],
    },
    trips: {
      say: "what-do-you-like-doing#2",
      after: [says.ploy("id-like-to-go#1", "“Let's go together!” she says."), ...foundSomebody],
    },
    music: {
      say: "like-music",
      after: [says.ploy("like-music#2", "“Do you like Thai songs?” she asks."), ...foundSomebody],
    },
  },
  after: [],
});

const alibi = dayQuestion("yesterday", {
  about: "memories",
  asks: [
    says.landlady(
      ["what-did-you-do-yesterday", "core-where-go-yesterday"],
      "“What did you do yesterday?” she asks.",
    ),
    "She is very polite. That is worse than angry.",
    large("You need an alibi."),
  ],
  list: "days",
  answers: {},
  after: [],
});

const fishForYou = "She says that she told only you about her very small fish.";
const price = "fill-it-up#2";
const aloud = "“A hundred and twenty baht,” she says.";

const whyMe = [
  firstOf(["Golf looks at his shoes.", you("why", "Ask him:")], []),
  says.landlady(price, aloud),
  `Golf doesn't need to answer: your landlady is at the door. ${fishForYou}`,
] as const;

const orangesFromNobody = [
  at("door", "envelope", "oranges"),
  "Later a bag of oranges hangs outside your door, from nobody. But you heard keys.",
  "You say it through the door.",
  you("thank-you", "Tell whoever it was:"),
] as const;

const atTwoInTheMorning = [
  at("door", "envelope"),
  "At two in the morning you still think about that card. Golf is awake, too. You tell him through the wall.",
  you("cant-sleep"),
  says.golf("cant-sleep#2"),
  large("He knows very well that it is the card."),
  go("Good night"),
] as const;

const shortLunch: Turns = [
  lengths({
    short: [],
    long: [],
    withoutNew: [says.mint("hello#1"), you("hello", "Answer her:")],
  }),
  says.mint("not-yet-hungry#1"),
  "A curry comes that you don't know. It is very red.",
  firstOf(
    [
      answer("is-this-one-spicy", {
        asks: "What do you ask them?",
        why: "Your ears get hot fast.",
      }),
    ],
    ["You point at it, and then at your tongue."],
  ),
  quote(says.ploy("is-this-one-spicy#2"), "“Only a little,” says Ploy."),
  quote(says.mint("dont-splash-me#2"), "“Just a little,” says Mint."),
  says.beam("is-this-one-spicy#1", "“Yes, very spicy,” says Beam."),
  large("Beam says it very calmly, and the others laugh."),
  go("Try it"),
  says.beam("how-long-staying", "“How long are you staying?” asks Beam."),
  "You try it, and Beam was right. He pushes the rice over to you.",
  "He thinks that you will leave again.",
  answer("live-here", { asks: "What do you tell him?", why: "You aren't leaving." }),
  closing("The whole lunch waits for you."),
];

const whoPasses = told`You wrote this name: ${word(envelope, "Nobody")}.`;

const notHer = wrongName("It wasn't her.");

const atTheRedLight = ["A red light.", returnsHere];

const newSoup = firstOf(
  [
    "Your ears remember the last one.",
    needed(you("is-this-one-spicy", "Ask her:")),
    says.cook("is-this-one-spicy#2"),
    ...bestSoup,
  ],
  [
    "The old soup is still there, too. She holds her spoon over both pots and waits.",
    needed(you("have-this-one", "Tell her:")),
    ...bestSoup,
  ],
);

export const secondWeek: readonly EveningScript[] = [
  {
    evening: 9,
    place: "dinner",
    ability: { line: "eaten-yet", words: "Tomorrow you ask a driver if he has eaten yet." },
    today: {
      last: "Bpâa Noi called it a second time: The not-spicy one is ready! Nobody took the bowl. Somebody coughed.",
      question: "Whose bowl was the second one?",
    },
    whole: [
      withEnglish(says.cook("where-off-to")),
      "A man coughs and takes his yellow helmet. She asks him that every evening, and he only laughs.",
      large("It is Lung Chai. He drives people home."),
      go("Look for him tomorrow"),
      fromThreeMinutes(
        at("motorbike"),
        says.driver("where-off-to"),
        ifSaid("to-this-place", {
          said: [
            "Now he asks you. You show him the map.",
            answer("to-this-place", { why: "You want to go home." }),
          ],
          never: ["He waits at the corner after work. You show him the map.", you("to-this-place")],
        }),
        mistaken(says.driver("to-this-place#1"), {
          believes: "You named a lane.",
          situation: ["He hasn't looked at the map. You hold your phone closer."],
          answer: answer("to-this-place", {
            asks: "What do you tell him again?",
            why: "He hasn't seen the map.",
          }),
          nodded: [
            lateRide,
            large("He drives round the corner twice. Then he looks at the map."),
            go("Ride on"),
          ],
          instead: [],
        }),
      ),
      beat("comes-back"),
      lateRide,
      lengths({
        short: ["The next day he drives you home. A red light."],
        long: ["A red light."],
      }),
      returnsHere,
      beat("you-ask"),
      boxIsStillFull,
      answer("eaten-yet", { asks: "What do you ask him?", why: "Everybody here asks this." }),
      says.driver("can-eat-spicy", "“I can eat spicy food,” he says."),
      "He answers very fast.",
      large("You didn't ask him that."),
      "So the second bowl was his. Only you and Bpâa Noi know it.",
      go("Say nothing"),
      inSixMinutes(at("motorbike"), "You see your door.", you("stop-here", "Tell him:")),
      beat("your-day"),
      at("boxing"),
      freeTonight,
      inSixMinutes(returnsHere),
      beat("stays-open"),
      when(freeTonight, {
        busy: [`But one minute is always possible. ${heLovesNews}`],
        unknown: [`So you sit down beside him. ${heLovesNews}`],
      }),
      toldGolf,
      when(toldGolf, {
        tell: [
          closing("Golf has heard Lung Chai's secret."),
          fromThreeMinutes(
            says.golf("really", "“Really?” he asks."),
            large("He laughs so loud that a light goes on across the street."),
            go("Good night"),
          ),
        ],
        keep: [
          fromThreeMinutes(
            says.golf("im-happy#2", "“What happened?” asks Golf."),
            "He has seen it in your face.",
            itsNothing,
            remember(saidNothing, "yes"),
          ),
        ],
        unknown: [],
      }),
    ],
    opens: {
      question: "Will the whole street know it next time?",
      recap: "Lung Chai doesn't eat spicy food, and you know his secret.",
      done: "You have a secret of Lung Chai's.",
      keepsQuiet: ["golf"],
      errand: { line: "to-this-place", words: "If you take a ride tomorrow:" },
    },
    gecko: "I have never fallen off a wall. Once, the wall moved.",
    afterAway: [
      {
        afterDays: 21,
        place: "stall",
        today: {
          last: "The stall at the corner. You always order the same there: not spicy.",
          question: "Somebody is waving at you.",
        },
        whole: [
          says.cook(["not-spicy-back", "long-time-no-see"], "“The not-spicy one is back!”"),
          "That is you. She pushes a stool towards you.",
          you("thank-you"),
          at("dinner"),
          large("Somebody else here eats not spicy too."),
          "But nobody is allowed to know.",
          go("Look who it is"),
          at("motorbike"),
          says.driver("can-eat-spicy", "He can eat spicy food, says Lung Chai."),
          "Lung Chai drives you home on his motorbike.",
          large("You didn't ask."),
          go("Ask him something else"),
          beat("comes-back"),
          returnsHere,
          beat("you-ask"),
          at("traffic"),
          "A red light.",
          listenFirst("eaten-yet"),
          says.driver("eaten-already"),
          large("He doesn't say what."),
          "But you can guess: not spicy.",
          remember(toldGolf, "keep"),
          go("Keep it to yourself"),
        ],
        opens: {
          question: "Will the whole street know it next time?",
          recap: "Lung Chai doesn't eat spicy food, and you know his secret.",
          done: "You have a secret of Lung Chai's.",
          keepsQuiet: ["golf"],
        },
        gecko: "You were away? I thought you were in the kitchen.",
      },
    ],
  },
  {
    evening: 10,
    place: "motorbike",
    today: {
      last: "Lung Chai doesn't eat spicy food. Only Bpâa Noi knew that, and now you know it, too.",
      question: "Does the whole street know it now?",
    },
    notTonight: eatenAlready,
    whole: [
      when(toldGolf, {
        tell: [
          says.golf("just-joking#1", "“I almost believed you!” calls Golf."),
          "In the morning Golf calls it across the street. He thinks that the box was a joke.",
          large("Lung Chai stands beside him, and he coughs."),
          go("Good morning"),
        ],
        keep: noNews,
        unknown: noNews,
      }),
      lengths({
        short: [beat("your-day"), at("door"), areYouMarried("Go and eat")],
        long: [beat("your-day"), at("door"), areYouMarried("Go and eat")],
        longest: [
          beat("your-day"),
          at("door"),
          firstOf(
            [areYouMarried("One more thing"), ...aGeckoInYourRoom],
            [areYouMarried("Go and eat")],
          ),
        ],
        withoutNew: [],
      }),
      beat("comes-back"),
      at("stall"),
      lengths({
        short: [],
        long: [
          says.cook("eat-here#1"),
          whatYouAlwaysTake((or) =>
            answer(lineOf(firstDinner, or), { why: "She has asked what you would like." }),
          ),
        ],
        withoutNew: [
          says.cook("eat-here#1"),
          whatYouAlwaysTake((or) => you(lineOf(firstDinner, or), "Listen first, then tell her:")),
        ],
      }),
      returnsWith("cook"),
      beat("you-ask"),
      at("dinner"),
      ...somebodyHasPaid,
      lengths({
        short: whoWasIt,
        long: [
          firstOf(
            [
              go("Look at her"),
              at("stall"),
              "She looks into her pan for a very long time.",
              you("why", "Ask her:"),
              itsNothingFromTheCook,
              sheKnowsWho,
            ],
            whoWasIt,
          ),
          when(saidNothing, { yes: ["You said the same words to Golf."], unknown: [] }),
        ],
      }),
      go("Good night"),
    ],
    opens: {
      question: "Who has paid for your dinner?",
      recap: "Somebody has paid for your dinner, and Bpâa Noi doesn't say who it was.",
      done: "Your dinner is paid.",
    },
    gecko:
      "You looked for your keys for ten minutes. I knew where they were. I didn't want to get involved.",
  },
  {
    evening: 11,
    place: "boxing",
    today: {
      place: "dinner",
      last: "Your dinner was paid. You asked Bpâa Noi about it, and she said: It's nothing.",
      question: "Who do you thank?",
    },
    whole: [
      "Golf is cleaning his boxing gloves in front of the house. It must be him.",
      lengths({
        short: [you(thanks), ...itWasGolf],
        long: [you(thanks), firstOf(becauseItsFun("Go in"), itWasGolf)],
        longest: [
          you(thanks),
          firstOf(
            [...becauseItsFun("Stay a little"), anySports],
            becauseItsFun("Go in"),
            itWasGolf,
          ),
        ],
        withoutNew: [listenFirst("thank-you"), ...itWasGolf],
      }),
      at("door"),
      "Your landlady comes down the stairs, and she is smiling. Or was it her?",
      thankThem({ why: "Just in case." }),
      says.landlady("thank-you-so-much#2"),
      large("Now two people have paid for one dinner."),
      lengths({ short: [go("Go to the corner")], long: [go("Say nothing")] }),
      fromThreeMinutes(beat("your-day"), whereToday, beat("comes-back"), returnsHere),
      beat("stays-open"),
      at("motorbike"),
      "At the corner stands Lung Chai. He looks at his helmet, and not at you.",
      thankThem({ asks: "What do you tell him?", why: "He is the only one left." }),
      says.driver("dont-know"),
      butYouDidntAsk,
      when(toldGolf, {
        tell: [
          "So it was Lung Chai. Golf took the box for a joke, and Lung Chai is very glad about that.",
        ],
        keep: ["So it was Lung Chai. He has noticed that nobody talks about his box."],
        unknown: ["So it was Lung Chai. He has noticed that nobody talks about his box."],
      }),
      lengths({
        short: [],
        long: [],
        longest: [go("Nod"), returnsHere],
        withoutNew: [go("Nod"), returnsHere],
      }),
      go("Good night"),
      at("door", "suitcase"),
      large("The next morning a suitcase stands in front of your door."),
      "It is old and brown, and it isn't yours.",
      go("Look around"),
    ],
    opens: {
      question: "Who is going away?",
      recap: "An old brown suitcase stood in front of your door, and it wasn't yours.",
      done: "Nobody is in the hall.",
      errand: { line: "thank-you-so-much", words: "If somebody helps you tomorrow:" },
    },
    gecko: "They asked me to move out once. With a broom. We didn't agree.",
  },
  {
    evening: 12,
    place: "rain",
    ability: { line: "live-here", words: "Tomorrow you say that you live here." },
    today: {
      place: "door",
      things: ["suitcase"],
      last: "In front of your door stands an old brown suitcase. It isn't yours.",
      question: "Who is going away?",
    },
    whole: [
      lengths({
        short: [...goingAlready, ...theyAreAllSure],
        long: [areYouLeaving],
        withoutNew: [
          firstOf([...goingAlready, listenFirst("there-yet#1")], [...goingAlready]),
          ...theyAreAllSure,
        ],
      }),
      at("stall"),
      says.cook(["core-when-go-back", "how-long-staying"], "“When do you go back?” she asks."),
      "Say it so loud that all four tables hear it.",
      needed(you("live-here", "Tell them:")),
      ...bananaForTheJourney,
      lengths({
        short: [go("Wait for the rain to stop")],
        long: [go("Wait for the rain to stop")],
        longest: [firstOf(ployOnThePhone, [go("Wait for the rain to stop")])],
      }),
      beat("comes-back"),
      returnsWith("golf"),
      fromThreeMinutes(
        beat("you-ask"),
        at("rain"),
        "The rain stops. Golf walks off with his suitcase. Everybody here asks this question.",
        you("where-off-to", "Ask him:"),
        says.golf("where-off-to#1"),
        large("With a suitcase."),
        "He walks once round the stall and sits down again.",
        go("Say nothing"),
      ),
      beat("stays-open"),
      at("dinner"),
      says.cook("yes-please#2"),
      large("You didn't order this soup."),
      "She makes it only for people who live here. And they all stay to watch.",
      go("Pick up the spoon"),
    ],
    opens: {
      question: "They are all looking at your soup. What are they waiting for?",
      recap: "Bpâa Noi put a soup in front of you that she makes only for people who live here.",
      done: "You live here. Now they all know it.",
      errand: { line: "where-off-to", words: "If you meet a neighbour tomorrow:" },
    },
    gecko: "You pay the rent. I live here. It works.",
  },
  {
    evening: 13,
    place: "dinner",
    ability: {
      line: "core-delicious-but-spicy",
      words: "Tomorrow you say that a soup is good, but spicy.",
    },
    tellsOf: ["dish", "meal"],
    today: {
      last: "Bpâa Noi has put a soup in front of you. She makes it only for people who live here.",
      question: "What are they all waiting for?",
    },
    notTonight: aboutAMeal,
    whole: [
      says.golf("really-really-delicious"),
      "Golf has the same soup. And he drinks two glasses of water.",
      large("Now everybody wants to hear what you say."),
      lengths({
        short: [go("Pick up the spoon")],
        long: [lookIntoYourBowl, ...doYouLiveHere, you("live-here")],
        longest: [lookIntoYourBowl, ...doYouLiveHere, you("live-here"), extra(hereForLong)],
        withoutNew: [lookIntoYourBowl, ...doYouLiveHere, listenFirst("live-here")],
      }),
      at("dinner"),
      "This soup is always spicy. The first spoon is wonderful. Then your ears get hot.",
      firstOf(
        [needed(you(deliciousButSpicy, "Tell Bpâa Noi:"))],
        ["You tell Bpâa Noi both: It's delicious, but spicy."],
      ),
      at("stall"),
      mistaken(says.cook(["wasnt-it-good", "really"]), {
        believes: "It wasn't good.",
        situation: [onlyTheBut],
        answer: itWasGood,
        nodded: [large("Now she believes that it wasn't good at all."), go("Tell her after all")],
        tellsAfterAll: true,
        instead: ["“Really?” asks Bpâa Noi.", onlyTheBut, itWasGood],
      }),
      inTheEvening(at("closed")),
      "First nobody says a word. Then she laughs.",
      large("She goes to the pot and tastes it herself."),
      "And she closes the stall, an hour early.",
      lengths({
        short: [go("Go home"), beat("comes-back"), at("door"), returnsWith("golf")],
        long: [go("Walk home with Golf"), ...andGolf],
        withoutNew: [go("Walk home with Golf"), ...andGolf],
      }),
    ],
    opens: {
      question: "What is she doing with the soup?",
      recap: "You told Bpâa Noi that her soup was delicious but spicy, and she closed early.",
      done: "The stall is dark, but in her kitchen there is still light.",
    },
    gecko: "Three people have screamed when they saw me. I counted it as applause.",
  },
  {
    evening: 14,
    place: "dinner",
    ability: { line: "want-to-try-some#2", words: "Tomorrow you say no, because you are full." },
    tellsOf: ["dish", "meal"],
    today: {
      place: "closed",
      isEvening: true,
      last: "You told Bpâa Noi: It's delicious but spicy. She closed early, and there was light in her kitchen until midnight.",
      question: "What has she done with the soup?",
    },
    notTonight: aboutAMeal,
    whole: [
      says.cook(["core-try-this-one", "never-eaten-durian#1"], "“Try this one,” she says."),
      "She has been waiting for you, and a new bowl is steaming on the table.",
      large("One chili less."),
      go("Sit down"),
      lengths({ short: [], long: [newSoup], withoutNew: [newSoup] }),
      beat("comes-back"),
      returnsHere,
      lengths({
        short: ["You eat all of it, and she is coming with the next bowl."],
        long: ["Three bowls are empty, and she is coming with the fourth."],
      }),
      needed(you(alreadyFull, "Tell her:")),
      at("stall"),
      says.cook("so-full#2", "“Was it good?” she asks."),
      "She asks everybody that. But this time she puts her spoon down and waits.",
      answer("delicious", { asks: "And? Was it?", why: "Every spoon was good." }),
      says.cook("thank-you"),
      large("For years they have all said “delicious”, and then asked for water."),
      "Now Golf wants the new soup, too. Then the next table. Then all of them.",
      go("Good night"),
      fromThreeMinutes(
        beat("your-day"),
        at("desk"),
        says.ploy("came-alone#1", "“You're brave!” says Ploy."),
        "The next morning at work Ploy has heard about it.",
        large("In her story you stood on a chair and shouted."),
        "But Ploy wasn't there.",
        go("Get down from the chair"),
        firstOf(
          [
            freeForLunch([
              says.ploy("core-free-tomorrow"),
              "Everybody is telling it, she says. And her friends Mint and Beam would like to have lunch with you.",
            ]),
          ],
          [
            freeForLunch([
              says.ploy("free-tonight", "“Are you free tonight?” she asks."),
              "Everybody is telling it, she says. And her friends Mint and Beam would like to eat with you.",
            ]),
          ],
        ),
      ),
      inSixMinutes(extra(whatYouLike)),
      inOneMinute(
        closing("Your card is in the envelope. And Ploy wants you to meet her friends at lunch."),
      ),
      beat("stays-open"),
      at("door"),
      says.golf("its-easy", "“It's easy,” says Golf."),
      "Later you ask Golf who tells everything to the others. He has small cards and a plan.",
      large("Everybody writes down one name."),
      "It is only a game, he says, and it is secret. He collects them.",
      go("Take a card"),
      at("door", "envelope"),
      envelope,
    ],
    opens: {
      question: "Which name have the others written?",
      recap:
        "You wrote down who tells everything to the others, and your card lies in an envelope.",
      done: "Your card is in the envelope. And at the corner your landlady has just whispered to you what she paid for a very small fish.",
      keepsQuiet: ["driver"],
      errand: { line: "is-this-one-spicy", words: "If you see a dish that you don't know:" },
    },
    gecko: "A moth told me all her plans for tomorrow. I let her finish. Then I ate her.",
  },
  {
    evening: 15,
    place: "door",
    today: {
      things: ["envelope"],
      last: "Your card is in its envelope. Golf has collected the cards of the others.",
      question: "Which name have they written?",
    },
    whole: [
      at("door", "envelope"),
      says.golf("sorry"),
      "He has looked at the cards, and he wasn't allowed to. He whispers.",
      large("Two cards have your name on them."),
      "Bpâa Noi's card is empty.",
      go("Let him in"),
      lengths({
        short: [says.landlady(price, aloud), `Your landlady is at the door. ${fishForYou}`],
        long: whyMe,
        withoutNew: whyMe,
      }),
      large("Today the whole street is laughing about it."),
      go("Oh no"),
      beat("your-day"),
      alibi,
      says.landlady("i-understand#2", "“Good!” she says."),
      "Golf tells her: he has asked everybody, and you told nobody about the fish.",
      large("So it wasn't you."),
      "And it wasn't your landlady. She would never tell the street about that fish.",
      beat("comes-back"),
      returnsHere,
      beat("stays-open"),
      lengths({
        short: [],
        long: orangesFromNobody,
        longest: [...orangesFromNobody, extra(...atTwoInTheMorning)],
        withoutNew: orangesFromNobody,
      }),
    ],
    opens: {
      question: "Why has Bpâa Noi written nothing?",
      recap: "Two cards had your name on them, and Bpâa Noi's card was empty.",
      done: "It wasn't you, and it wasn't your landlady.",
      keepsQuiet: ["cook", "driver"],
    },
    gecko: "A spider lives behind your mirror. She works nights. We nod.",
  },
  {
    evening: 16,
    place: "stall",
    tellsOf: ["dish", "meal"],
    today: {
      place: "door",
      things: ["envelope"],
      last: "Bpâa Noi's card was empty. You come past her stall on your way to a lunch for four.",
      question: "Why has she written nothing?",
    },
    notTonight: aboutAMeal,
    whole: [
      says.cook("where-off-to"),
      "You ask her about her card. She forgets every name, she says. And that is even true.",
      large("And then she asks you something."),
      "That was no answer.",
      go("Go to lunch"),
      at("lunch-four"),
      firstOf(
        [says.ploy("mint-and-beam"), ...mintWillOrder("Mint will order for everybody.")],
        [
          says.ploy("this-is-my-friend", "“This is my friend,” says Ploy."),
          ...mintWillOrder("Mint will order for everybody. The other one is Beam."),
        ],
      ),
      beat("comes-back"),
      lengths({ short: [], long: [returnsHere], withoutNew: [returnsHere] }),
      beat("your-day"),
      bigTalkHere(shortLunch),
      beat("stays-open"),
      at("desk"),
      says.beam("be-careful", "“Be careful!” says Beam."),
      "On the way back you tell them about your street, where somebody tells everything to the others. Beam has eaten there once.",
      large("You look left and right. No car is coming."),
      "But he was right about the curry.",
      go("Go back to work"),
    ],
    opens: {
      question: "What does Beam know?",
      recap: "Beam told you to be careful, and he knows something about your street.",
      done: "Beam says little, and so far he has always been right.",
      keepsQuiet: ["driver"],
    },
    gecko: "I don't bite. I was asked to say that.",
  },
  {
    evening: 17,
    place: "lunch-four",
    ability: { line: "eaten-yet", words: "Tomorrow you ask Lung Chai about his dinner." },
    today: {
      place: "door",
      things: ["envelope"],
      last: "Beam said: Be careful! And the name that you wrote down is still in its envelope.",
      question: "What does Beam know?",
    },
    notTonight: notYet,
    whole: [
      lengths({
        short: [],
        long: [
          meaning({ "why#2": "It's nothing." }, says.beam("why#2", "“It's nothing,” says Beam.")),
          "At lunch you ask who tells everything to the others. Everybody says a name. Beam only smiles, and you ask him why.",
          large("He knows something."),
          "Bpâa Noi gave the same answer when your dinner was paid.",
          go("Leave the table"),
          at("motorbike"),
          says.driver("where-off-to"),
          "After work you want to see a new shop. You show him the map.",
          answer("to-this-place"),
        ],
      }),
      beat("comes-back"),
      inTheEvening(at("traffic")),
      lengths({ short: [], long: atTheRedLight, withoutNew: atTheRedLight }),
      beat("you-ask"),
      inOneMinute("A red light."),
      "It is getting dark, and he has been driving all day.",
      answer("eaten-yet", { asks: "What do you ask him?" }),
      beat("your-day"),
      dinnerForTheDriver,
      beat("stays-open"),
      inTheEvening(at("dinner", "power-out")),
      large(
        "Late in the evening you come past the stall. Four tables are full, and everybody is listening.",
      ),
      go("Stand still"),
      "Somebody is on the phone in the dark. You catch a few words.",
      ifRecorded(says.somebody("core-learning-muay-thai"), "That is Golf."),
      says.somebody("word-hundred-and-twenty", "“A hundred and twenty.”"),
      "That is your landlady's fish.",
      says.somebody("not-spicy", "“Not spicy.”"),
      "That is you.",
      go("Go closer"),
      says.somebody(
        lineOf(dinnerForTheDriver, "word-fried-rice"),
        "And then he says what you told him at the red light.",
      ),
      "You told that to one person.",
      go("Look who it is"),
      inTheEvening(at("motorbike", "power-out")),
      large("There is no phone. Lung Chai tells it to his motorbike."),
      "You all tell him something at the red light. And at night four tables listen.",
      when(envelope, {
        landlady: notHer,
        cook: notHer,
        ploy: notHer,
        golf: wrongName("It wasn't him."),
        driver: [
          go("Open your envelope"),
          whoPasses,
          large("You were right."),
          "And you told him everything all the same.",
        ],
        unsure: [],
        unknown: [],
      }),
      go("Good night"),
    ],
    opens: {
      question: "Does Lung Chai know that everybody hears him?",
      recap: "Lung Chai tells everything to his motorbike, and four tables listen.",
    },
    gecko: "He talks to a motorbike. You talk to a phone. And I'm the strange one.",
  },
];

function areYouMarried(next: string): DayQuestion {
  const she = large("She always agrees.");
  return dayQuestion("married", {
    about: "day",
    asks: [
      says.landlady(
        ["are-you-married", "not-married-yet#1"],
        "Your landlady asks whether you are married.",
      ),
      "In the evening she stands at your door. Older people ask this early here. They are only curious.",
    ],
    answers: {
      no: {
        words: "I'm not married yet.",
        say: "not-married-yet",
        after: [
          says.landlady("not-married-yet#2", "“Me neither!” she says."),
          she,
          "To married people she says “Me too!”",
          go(next),
        ],
      },
      yes: {
        words: "Yes, I am.",
        after: [
          firstOf([you("im-married")], ["You nod."]),
          says.landlady("me-too", "“Me too!” she says."),
          she,
          "To all the others she says “Me neither!”",
          go(next),
        ],
      },
    },
    after: [
      says.landlady("oh-i-see", "“Oh, I see,” she says."),
      large("She smiles, too. She has understood something, but not what."),
      go(next),
    ],
    quiet: "Just smile",
    isPrivate: true,
  });
}

function whatYouAlwaysTake(says_: (or: string) => Turns[number]) {
  return when(firstDinner, {
    nothing: theBestPot,
    own: theBestPot,
    unknown: theBestPot,
    other: ["At the stall you take what you always take.", says_("order-khao-pad-chicken")],
  });
}

function thankThem(words: Pick<You, "asks" | "why">) {
  return lengths({
    short: [answer(thanks, words)],
    long: [answer(thanks, words)],
    withoutNew: [answer("thank-you", words)],
  });
}

function becauseItsFun(next: string): Turns {
  return [
    says.golf("sorry#2"),
    "So it was Golf.",
    you("why", "Ask him:"),
    says.golf("why#1"),
    large("He looks at his gloves, very proud."),
    "He hasn't asked what you mean.",
    go(next),
  ];
}

function whatTheyHeard(before: string, golf: string): Turns {
  return [
    firstOf(
      [
        ...goingAlready,
        answer("there-yet#1", {
          asks: "And? Are you going today?",
          why: "You aren't going today.",
        }),
      ],
      [...goingAlready],
    ),
    at("rain"),
    before,
    golf,
    "Bpâa Noi thought of your family: “You are going home.”",
    large("By the morning they all knew: “You are leaving, and you have no suitcase.”"),
    go("Say something"),
  ];
}

function youWent(said: string, forgot: string): Turns {
  return whatTheyHeard(
    `In Thai, “I went” and “I'm going” are the same word. So this is what became of “${said}”:`,
    `Golf forgot ${forgot}: “You are going.”`,
  );
}

function freeForLunch(asks: DayQuestion["asks"]): DayQuestion {
  return dayQuestion("tomorrow", {
    about: "plans",
    asks,
    answers: {
      free: { words: "I'm free.", say: "free-tonight#1", after: [] },
      busy: {
        words: "I have to work.",
        say: ["core-have-to-work", "hows-it-going#2"],
        after: ["She only means the lunch break, so she counts that as a yes."],
      },
    },
    after: [],
  });
}

function mintWillOrder(aloudToo: string): Turns {
  return [
    lengths({
      short: ["Ploy has brought two friends along."],
      long: ["Yesterday Mint had no time, so lunch is today."],
    }),
    large(aloudToo),
    "Nobody asks her what she would like herself.",
    go("Sit down"),
  ];
}

function wrongName(was: string): Turns {
  return [go("Open your envelope"), whoPasses, large(was), "It was the one who never says a word."];
}
