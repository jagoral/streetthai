import {
  answer,
  askedAgain,
  at,
  beat,
  bigTalkHere,
  closed,
  choose,
  deed,
  dayQuestion,
  extra,
  firstOf,
  go,
  ifSaid,
  large,
  lengths,
  lineOf,
  listenFirst,
  meaning,
  mistaken,
  needed,
  plate,
  remember,
  returnsHere,
  returnsWith,
  says,
  seen,
  servedWord,
  told,
  when,
  withEnglish,
  word,
  you,
  type Deed,
  type EveningScript,
  type LineOf,
  type Mistaken,
  type Turns,
} from "../script.ts";
import type { LineId } from "../lines.ts";
import {
  dinner,
  eatenWithPloy,
  eatenWithTheCook,
  firstDinner,
  mealBefore,
  tiredWithGolf,
  weekendWithGolf,
} from "./day-questions.ts";
import { firstTalk, firstTalkWith, landladyKnows } from "./first-talks.ts";
import {
  cookedForYou,
  eatenAlready,
  fromThreeMinutes,
  hereItIs,
  inOneMinute,
  inSixMinutes,
  sayLetsGo,
  likeIt,
  notYet,
  plateFromTheCook,
  thanksALot,
} from "./story-parts.ts";

const notSpicyReady = firstOf(
  [says.cook("not-spicy-ready")],
  [says.cook("smells-so-good#1"), "“The not-spicy one is ready!”"],
  ["“The not-spicy one is ready!” calls Bpâa Noi."],
);

const herQuestion = ["She is your landlady. You ask her who told her about you."] as const;

const aDelivery = "Somebody brings food. But you haven't ordered anything.";

const itIsGolf = "It is Golf, from next door.";

const eatenWithGolf = dayQuestion("eaten", {
  about: "day",
  asks: [says.golf("eaten-yet#2"), "He has heard so much about your dinner. Now he asks you."],
  answers: {
    no: { say: notYet, after: [] },
    yes: { say: eatenAlready, after: [] },
  },
  after: [],
});

const whoToldGolf = when(plateFromTheCook, {
  yes: [large("He has never met Ploy. So who told him? The cook?")],
  unknown: [large("And he has never met Ploy. So who told him?")],
});

const soFull = ["so-full", "no-thank-you"] as const;

const youLikeHerFood = answer("delicious", { why: "You like her food." });

const plateIsFull: Mistaken = mistaken(says.cook("wasnt-it-good"), {
  believes: "You don't like it.",
  situation: ["You have listened so hard that your plate is still full."],
  answer: youLikeHerFood,
  nodded: [
    large("She looks into her pan and tastes it herself."),
    "She tastes it a second time.",
    go("Tell her after all"),
  ],
  tellsAfterAll: true,
  instead: [
    says.cook("so-full#2", "“Was it good?” asks Bpâa Noi."),
    "You have eaten one spoon so far, because you were listening.",
    youLikeHerFood,
  ],
});

const heardNoodles = says.cook(
  "i-hear-you-had-noodles",
  "Bpâa Noi has heard that you went for noodles.",
);

const whoToldHer: Deed = {
  ...deed(closed(heardNoodles), {
    situation:
      "Golf is with you, and your landlady is sitting behind you. One of them has told her your story.",
    fits: "Golf",
    other: "Your landlady",
    otherwise: [
      at("dinner"),
      says.landlady("really", "“Really?” she says."),
      large("From you she heard soup. She knows nothing about noodles."),
      "But Golf is looking at his shoes.",
      go("Ask Golf"),
      at("stall"),
    ],
  }),
  asks: "“Who told her that?” You ask:",
};

const sheAsksAgain = "Then she has another question. Your last meal was hours ago.";

const fromThePanInFront = ["You point at the pan in front.", you("have-this-one")] as const;

const noodlesAfterAll = [
  "Now you really want noodles.",
  answer(lineOf(firstDinner, "order-khao-pad-chicken"), {
    why: "That is what you told Ploy.",
  }),
] as const;

const yourOrder = when(firstDinner, {
  nothing: fromThePanInFront,
  own: fromThePanInFront,
  unknown: fromThePanInFront,
  "boat-noodles": noodlesAfterAll,
  "pad-see-ew": noodlesAfterAll,
  "tom-yum-noodles": noodlesAfterAll,
  other: [
    told`No noodles tonight. You want ${word(firstDinner, "fried rice")}.`,
    answer(lineOf(firstDinner, "order-khao-pad-chicken"), {
      why: "That is what you told Ploy.",
    }),
  ],
});

const plateForWhoNeedsIt = [ifSaid("delicious", { said: [], never: [plateIsFull] })];

const dinnerAtHers = [
  go("Stay a little longer"),
  says.golf("im-good#2"),
  "You went to the market first, so dinner comes late.",
  you("not-yet-hungry"),
  at("door"),
  mistaken(says.landlady("eaten-already#1"), {
    believes: "You have eaten already.",
    situation: ["You meet your landlady on the stairs. She thinks that you come from dinner."],
    answer: answer("not-yet-hungry"),
    nodded: ["But she hears your stomach."],
    instead: [],
  }),
  says.landlady("not-yet-hungry#1", "“Come and eat!” she says."),
  large("She has cooked too much again. She always does."),
  go("Eat with her"),
] as const;

const orderFromTheLastTable = fromTableToTable(
  "Now she knows how you eat. But she forgets every name.",
  "Wait for your food",
);

const theTruth = dayQuestion(dinner.id, {
  about: "day",
  asks: [
    says.landlady("eaten-already#1"),
    "Your landlady heard soup, and now she hears noodles. She wants the truth.",
    large("What was your last meal really?"),
  ],
  list: "dishes",
  answers: { nothing: { words: "nothing at all", say: notYet, after: [] } },
  after: [],
});

const whoToldTheCook = choose("who-told-the-cook", "Who told her that?", {
  golf: "Golf",
  landlady: "Your landlady",
});

export const firstWeek: readonly EveningScript[] = [
  {
    evening: 1,
    place: "desk",
    answer: [
      "Here you have a room in a small street in Thailand, and a desk beside Ploy's.",
      "Wherever you really are, your real day counts here.",
    ],
    firstTalk,
    opens: {
      turns: [
        at("door"),
        "Evening. Keys jingle on the stairs. A woman you don't know stops in front of you.",
        ...landladyKnows,
      ],
      question: "Who told this woman about you?",
      recap: "A woman on the stairs knew something about your day, and nobody had told her.",
    },
    gecko: false,
  },
  {
    evening: 2,
    place: "door",
    today: {
      place: "desk",
      last: "Ploy gave you a banana. Then, on the stairs, a woman asked you: “A banana! Was it good?”",
      question: "Who told her about it?",
    },
    whole: [
      says.landlady("hello#1"),
      "It is her again.",
      you("hello", "Answer her:"),
      says.landlady(["core-cant-remember", "dont-know"]),
      when(firstTalkWith, {
        ploy: ["She is your landlady. You ask her who told her about the banana."],
        cook: herQuestion,
        driver: herQuestion,
        golf: herQuestion,
        unknown: herQuestion,
      }),
      large("So find it out yourself: tell something to one person only."),
      "Then see who knows it next time.",
      go("I'll tell only Ploy"),
      beat("your-day"),
      at("desk"),
      firstDinner,
      lengths({ short: [], long: [], longest: [mealBefore] }),
      beat("you-ask"),
      "Her own lunch is still closed.",
      you("and-you", "Ask her back:"),
      says.ploy(["there-yet#1", "not-yet-hungry"]),
      "So she takes two bananas, and one is for you.",
      you("thank-you"),
      beat("comes-back"),
      returnsHere,
      lengths({
        short: [],
        long: [
          at("stall"),
          plate(firstDinner, {
            who: "cook",
            situation: [
              "In the evening you order the same again at the stall. She puts a plate in front of you. Is it yours?",
            ],
            believes: "You ordered what is on this plate.",
            spoke: {
              tells: "It was the wrong plate. She laughs, and takes it back.",
              go: "Eat and go home",
            },
            nodded: {
              tells: told`So tonight you eat ${servedWord}.`,
              go: told`${servedWord} is fine`,
            },
            remembers: remember(plateFromTheCook, "yes"),
          }),
        ],
      }),
    ],
    opens: {
      question: "Who will know it next time?",
      recap: "You told Ploy what you had eaten, and nobody else.",
      done: "You told Ploy what you had.",
    },
    gecko: "I was asked what I do for a living. I said yes.",
  },
  {
    evening: 3,
    place: "door",
    tellsOf: ["dish"],
    today: {
      last: "You told Ploy what you had:",
      said: firstDinner,
      question: "Who knows it now?",
    },
    whole: [
      when(firstDinner, {
        nothing: somebodyKnocks("order-khao-pad-chicken", [
          large("You told Ploy that you hadn't eaten."),
        ]),
        other: somebodyKnocks(lineOf(firstDinner, "order-khao-pad-chicken"), [
          large("You said exactly this to Ploy."),
        ]),
        unknown: somebodyKnocks("order-khao-pad-chicken", []),
      }),
      go("Open the door"),
      at("door", "bag"),
      says.golf("brought-you-something", "“I've brought you something,” he says."),
      when(firstDinner, {
        nothing: [
          `${itIsGolf} He has heard that you haven't eaten for two days.`,
          "That isn't true, but here is dinner. And a mango.",
        ],
        own: [`${itIsGolf} He couldn't find what you had, so it is fried rice. And a mango.`],
        other: [
          `${itIsGolf} He has heard that you ate only half of it.`,
          "That isn't true, but here is more. And a mango.",
        ],
        unknown: [
          `${itIsGolf} He has heard that you had no dinner.`,
          "You never said that, but here it is. And a mango.",
        ],
      }),
      answer("thank-you", { why: "He has brought you dinner." }),
      fromThreeMinutes(
        "He looks at the bag for a long time.",
        you("eaten-yet", "Ask him:"),
        beat("your-day"),
        eatenWithGolf,
      ),
      beat("comes-back"),
      returnsHere,
      meaning(
        { "yes-i-have#1": "Do you like it?" },
        says.golf("yes-i-have#1", "“Do you like it?” he asks."),
      ),
      lengths({
        short: ["You sit down on the step and share the mango."],
        long: ["So you share it all, on the step in front of your door."],
      }),
      needed(you(likeIt)),
      inOneMinute(beat("you-ask"), "He is eating faster than you.", you("and-you", "Ask him:")),
      beat("stays-open"),
      says.golf(["like-it-a-lot#1", "yes-i-like-it#2"]),
      lengths({
        short: ["He has eaten more than half of it.", whoToldGolf, go("Good night")],
        long: ["He has eaten more than half of it.", whoToldGolf, go("Good night")],
        longest: [
          large("He has eaten more than half of it."),
          go("Stay a little longer"),
          returnsHere,
          says.golf("just-a-little#2", "“Have some more!” he says."),
          "He thinks that you are still hungry, so he brings you a plate of rice.",
          you(soFull),
          mistaken(says.golf("delicious#2"), {
            believes: "You are still hungry.",
            situation: ["You ate the rice all the same. He looks at your empty plate."],
            answer: answer(soFull, { why: "You can't eat any more." }),
            nodded: [
              large("He comes back with a second plate. It is fuller than the first one."),
              go("Tell him after all"),
            ],
            tellsAfterAll: true,
            instead: [],
          }),
          says.golf("dont-know#1"),
          "Now nobody in this house is hungry.",
          whoToldGolf,
          go("Good night"),
        ],
      }),
    ],
    opens: {
      question: "What will the others hear?",
      recap: "Golf brought you a mango, and you told him that you like it a lot.",
      done: "Golf knows that you like mango a lot.",
      errand: { line: "eaten-yet", words: "If you eat with somebody tomorrow:" },
    },
    gecko: "There was another gecko on this wall. We discussed it. Now there's one.",
  },
  {
    evening: 4,
    place: "door",
    today: {
      last: "Golf brought you mango, and you told him:",
      said: "like-it-a-lot",
      question: "What did the others hear?",
    },
    whole: [
      mistaken(says.landlady("dont-you-like-mango"), {
        believes: "You don't like mango.",
        situation: ["She stands at your door."],
        answer: answer(likeIt, { why: "You told Golf something else." }),
        nodded: [
          says.landlady("what-a-pity", "“What a pity!” she says."),
          large("She goes upstairs again. There was a bag in her hand."),
          go("Shut the door"),
          "Golf tells her that you like mango.",
        ],
        instead: [
          says.landlady("yes-i-have#1", "“Did you like it?” asks your landlady."),
          "She means the mango from Golf.",
          answer(likeIt),
        ],
      }),
      at("door", "three-bags"),
      large("An hour later three bags hang outside your door. All mango."),
      lengths({
        short: ["In this street people listen to you.", go("Go to work")],
        long: [
          "In this street people listen to you. Now somebody is knocking.",
          go("Open the door"),
          says.landlady(hereItIs, "“I've brought you something,” says your landlady."),
          "It is a fourth bag, and she holds it out to you.",
          you("thank-you"),
        ],
      }),
      beat("your-day"),
      at("desk"),
      eatenWithPloy,
      beat("you-ask"),
      "Her own lunch is still closed.",
      you("and-you", "Ask her back:"),
      lengths({
        short: [
          hungryPloy("You have three bags of mango with you."),
          says.ploy(thanksALot),
          large("She has eaten half of it already."),
        ],
        long: [
          hungryPloy("You have four bags of mango with you."),
          "Ploy is hungry. Say it as your landlady did.",
          you(hereItIs),
          says.ploy(thanksALot),
          large("She has eaten half of it already."),
          "Three bags are left.",
          go("Take one to Golf"),
        ],
      }),
      beat("comes-back"),
      lengths({
        short: [
          returnsHere,
          at("door"),
          "In the evening Golf takes a bag, too, and shuts his door.",
        ],
        long: [
          at("door"),
          "Golf opens his door, but only a little.",
          returnsHere,
          "You hold out a bag.",
          answer(hereItIs),
          says.golf(thanksALot),
          "He says thank you, takes the bag and shuts his door.",
        ],
      }),
      large("Thump. Thump."),
      go("Good night"),
    ],
    opens: {
      question: "What is Golf hiding in there?",
      recap: "Golf shut his door. Thump. Thump.",
      done: "Golf has his mango again.",
      keepsQuiet: ["golf"],
    },
    gecko: "I am not a hook.",
  },
  {
    evening: 5,
    place: "boxing",
    today: {
      place: "door",
      last: "Golf shut his door. Thump. Thump.",
      question: "What is he hiding in there?",
    },
    whole: [
      says.golf("core-learning-muay-thai", "Golf is learning Muay Thai."),
      large("It was his first class, and somebody beat him."),
      says.golf("shes-nine", "She is nine."),
      go("Sit down beside him"),
      beat("your-day"),
      lengths({ short: [], long: [], longest: [extra(weekendWithGolf)] }),
      tiredWithGolf,
      beat("you-ask"),
      you("and-you", "Ask him back:"),
      deed(says.golf("leg-hurts", "“My leg hurts,” he says."), {
        fits: "Let him rest",
        other: "Take him for a walk",
        otherwise: [
          says.golf("that-hurts", "“Ow!” he says."),
          large("On the second step he sits down again."),
          go("Let him rest"),
        ],
      }),
      beat("comes-back"),
      "His leg hurts, so he rests. You were at the market after work, and one of your bags is for him.",
      answer(hereItIs),
      says.golf(thanksALot),
      large("His leg hurts a little less already."),
      returnsHere,
      lengths({
        short: [go("Good night")],
        long: dinnerAtHers,
        withoutNew: dinnerAtHers,
      }),
    ],
    opens: {
      question: "How long does it stay a secret?",
      recap: "Golf told you that a girl of nine had beaten him, and only you know it.",
      done: "Golf told it to you, and only to you.",
    },
    gecko: "He was beaten by a small one. It happens. I don't talk about the ant.",
  },
  {
    evening: 6,
    place: "desk",
    tellsOf: ["dish"],
    today: {
      place: "boxing",
      last: "A girl of nine beat Golf. He told it to you, and only to you.",
      question: "How long does it stay a secret?",
    },
    notTonight: notYet,
    whole: [
      says.ploy("lets-go-eat", "“Let's go eat!” says Ploy."),
      "It is noon, and Ploy is hungry.",
      needed(sayLetsGo),
      at("stall"),
      says.cook("fell-off-scooter#1", "“Where does it hurt?”"),
      "You are at the corner with Ploy. Bpâa Noi, the cook, calls across the street to Golf.",
      large("So it was a secret until noon."),
      lengths({
        short: [
          "You told nobody. Now Golf and your landlady will each hear another dinner from you.",
          go("Wait for the evening"),
        ],
        long: ["In her story the girl was only seven.", go("Sit down")],
      }),
      lengths({
        short: [],
        long: plateForWhoNeedsIt,
        longest: [plateIsFull],
        withoutNew: plateForWhoNeedsIt,
      }),
      fromThreeMinutes(
        at("dinner"),
        says.golf("leg-hurts", "“My leg hurts,” says Golf."),
        "He says it to Bpâa Noi, but he looks at you.",
        large("You told nobody. So it was Golf himself, or your landlady."),
        "Tell each of them a different dinner. Then wait: which one will you hear again?",
        go("Set a trap"),
        beat("your-day"),
        at("boxing"),
        says.golf("are-you-tired", "“Are you tired?” asks Golf."),
        "In the evening Golf sits on the stairs. You ask about his leg, but he asks about you.",
        askedAgain(tiredWithGolf, { why: "It is your day, so only you know it." }),
      ),
      beat("comes-back"),
      at("boxing"),
      returnsHere,
      says.golf("eaten-already#1"),
      firstOf(
        ["It isn't true, and one word is enough.", you("word-noodles", "Tell Golf:")],
        [
          "It isn't true. You tell Golf the name of a dish with noodles.",
          you("order-pad-see-ew-chicken"),
        ],
      ),
      beat("you-ask"),
      lengths({
        short: [
          "He nods slowly. About his own dinner he says nothing.",
          answer("and-you", {
            asks: "What do you ask him?",
            why: "You want to know it from him, too.",
          }),
          beat("stays-open"),
          says.golf("eaten-already"),
          "And your landlady hears another story from you: soup.",
        ],
        long: [
          at("door"),
          "Golf goes in. Your landlady comes up the stairs.",
          "First you ask her what everybody here asks in the evening.",
          answer("eaten-yet", {
            asks: "What do you ask her?",
            why: "That is how people begin here.",
          }),
          says.landlady("eaten-already"),
          says.landlady("eaten-already#1"),
          "This story is only for her.",
          you("order-tom-yum-shrimp"),
          beat("stays-open"),
          says.landlady("sounds-good", "Your landlady nods."),
        ],
      }),
      large("Now there are two stories in the street."),
      "What you really had, you told nobody.",
      lengths({
        short: [go("Good night")],
        long: [go("Good night")],
        longest: [
          go("Hold the door for her"),
          returnsHere,
          says.landlady("yes-i-have#1", "“Did you like it?” she asks."),
          "She means the mango that she brought you.",
          you(likeIt),
          says.landlady("yes-i-like-it#2"),
          large("She has five more at home."),
          go("Good night"),
        ],
      }),
    ],
    opens: {
      question: "Which story will you hear again?",
      recap: "You told Golf that you had noodles, and your landlady that you had soup.",
      done: "Golf heard about noodles, and your landlady about soup.",
      keepsQuiet: ["golf", "landlady"],
    },
    gecko: "I ate a mosquito tonight. She had just eaten you.",
  },
  {
    evening: 7,
    place: "boxing",
    today: {
      place: "stall",
      last: "You told Golf that you had noodles, and your landlady that you had soup.",
      question: "Which story will you hear again?",
    },
    tellsOf: ["dish", "meal"],
    whole: [
      says.golf("lets-go-eat", "“Let's go eat!” says Golf."),
      "The next evening Golf knocks at your door.",
      sayLetsGo,
      at("stall"),
      whoToldHer,
      says.golf("dont-know"),
      "He says it very fast, and goes to look for a table.",
      large("Noodles. So it came from Golf."),
      "He can't keep a secret. Not even his own.",
      go("Turn back to Bpâa Noi"),
      fromThreeMinutes(
        beat("your-day"),
        lengths({
          short: [],
          long: [says.cook("im-good#2"), `Bpâa Noi laughs about him. ${sheAsksAgain}`],
          longest: [
            firstOf(
              [
                says.cook("i-hear-you-had-noodles"),
                "Bpâa Noi makes noodles herself, every evening.",
                you("no-no"),
                says.cook("im-good#2"),
                `She believes you. ${sheAsksAgain}`,
              ],
              [says.cook("im-good#2"), `Bpâa Noi laughs about him. ${sheAsksAgain}`],
            ),
          ],
        }),
        ifSaid("not-yet-hungry", {
          said: [answer("not-yet-hungry", { why: "You haven't eaten yet." })],
          never: [answer(notYet, { why: "You haven't eaten yet." })],
        }),
        says.cook("eat-here#1"),
        yourOrder,
      ),
      says.cook(["want-it-spicy", "holy-basil-and-egg#1"], "Bpâa Noi holds up a chilli."),
      lengths({
        short: ["You order fried rice, and she loves chillies."],
        long: ["She puts chillies into everything, even into rice."],
      }),
      needed(you("not-spicy")),
      at("dinner"),
      lengths({
        short: [orderFromTheLastTable],
        withoutNew: [orderFromTheLastTable, beat("comes-back"), returnsWith("landlady")],
        long: [
          fromTableToTable(
            "So that is how stories change here. But who told Golf about your first dinner?",
            "Watch her cook",
          ),
        ],
      }),
      inSixMinutes(
        at("dinner"),
        theTruth,
        says.landlady("really", "“Really?” she says."),
        large("The truth is much shorter than the stories."),
        beat("comes-back"),
        returnsHere,
      ),
      fromThreeMinutes(
        beat("you-ask"),
        at("stall"),
        "She cooks for the whole street. But where is her own plate?",
        answer("eaten-yet", {
          asks: "What do you ask her?",
          why: "She asks everybody, every evening.",
        }),
        says.cook("there-yet#1", "“Not yet,” she says."),
        "She hasn't eaten either. Most evenings she is the one who asks.",
        large("Now she knows how you eat. But she forgets every name."),
        go("Wait for your food"),
      ),
    ],
    opens: {
      question: "What will she call when it is ready?",
      recap: "You ordered at the stall, and Bpâa Noi didn't ask for your name.",
      done: "Your food is still in the pan, and she doesn't know your name.",
      errand: { line: "not-spicy", words: "If you order something tomorrow:" },
    },
    gecko: "A child called me a crocodile. Finally.",
    afterAway: [
      {
        afterDays: 7,
        place: "stall",
        today: {
          last: "Somebody tells everything to the others. So you told Golf that you had noodles, and your landlady that you had soup.",
          question: "Which story did you hear again?",
        },
        whole: [
          large("The street has decided where you were."),
          "Up north. You bought a boat there.",
          go("Sit down"),
          says.cook("eat-here#2"),
          "She pulls out a stool for you.",
          you("thank-you"),
          closed(says.cook("i-hear-you-had-noodles", "She has heard that you went for noodles.")),
          "Golf heard noodles from you, and your landlady heard soup. Now listen to the cook.",
          whoToldTheCook,
          withEnglish(says.cook("i-hear-you-had-noodles", "Noodles, she says.")),
          large("So it came from Golf."),
          "He told nobody, he says. Almost nobody.",
          go("Sit a little longer"),
          beat("your-day"),
          eatenWithTheCook,
          beat("comes-back"),
          returnsHere,
          beat("you-ask"),
          "She has cooked for everybody, all day.",
          listenFirst(["are-you-tired", "eaten-yet"]),
          says.cook(["are-you-tired#2", "eaten-already"]),
          large("And there is a plate in front of you."),
          "Not spicy, because she saw your face last time.",
          remember(cookedForYou, "yes"),
          go("Good night"),
        ],
        opens: {
          question: "What will she call when your food is ready?",
          recap: "You ate at the stall, and the street says that you have a boat.",
          done: "You have a boat, they say.",
        },
        gecko: "I hear you have a boat now. Nobody tells me anything.",
      },
    ],
  },
  {
    evening: 8,
    place: "stall",
    today: {
      last: "Your food was still in the pan, and Bpâa Noi doesn't know your name.",
      question: "What did she call when it was ready?",
      withBigTalk: {
        last: "First you hear what Bpâa Noi called when your food was ready.",
        question: "Then lunch with Ploy. Your first whole talk.",
      },
    },
    notTonight: ["there-yet#1", ...eatenAlready],
    whole: [
      notSpicyReady,
      when(cookedForYou, {
        yes: ["She has cooked for you: not spicy."],
        unknown: ["You had ordered: not spicy. She called it across four tables, last night."],
      }),
      large("That is you now."),
      "She forgets every name. But she remembers what people eat.",
      go("Go to work"),
      at("desk"),
      bigTalkHere([
        "Lunch with Ploy waits for you. Today there is time for hello.",
        go("Stop at her desk"),
        "Ploy looks up from her screen.",
        answer("hello", { asks: "What do you say first?" }),
        says.ploy("hello#1"),
        "Her lunch box is still closed.",
        answer("eaten-yet", { asks: "What do you ask her?" }),
        says.ploy(["there-yet#1", "not-yet-hungry"]),
        go("Go back to work"),
      ]),
      beat("comes-back"),
      returnsHere,
      beat("stays-open"),
      at("dinner"),
      notSpicyReady,
      "In the evening she calls it again.",
      large("But you have your food already."),
      "Nobody answers. Somebody coughs.",
      go("Good night"),
    ],
    opens: {
      question: "Whose bowl was the second one?",
      recap: "Bpâa Noi called “the not-spicy one” twice, and somebody coughed.",
      done: "Lunch with Ploy waits for you.",
    },
    gecko: "You opened the fridge three times tonight. Nobody had moved in.",
  },
];

function somebodyKnocks(dish: LineId | LineOf, tail: Turns): Turns {
  const knock = "Somebody knocks, and a man says the dish that you told Ploy.";
  return [seen(says.golf(dish, knock), "A man at your door"), aDelivery, ...tail];
}

function hungryPloy(situation: string): Deed {
  return deed(says.ploy("not-yet-hungry"), {
    situation,
    fits: "Give her one",
    other: "Go on working",
    otherwise: [
      withEnglish(says.ploy("not-yet-hungry")),
      large("Now you hear her stomach, too."),
      go("Give her a bag"),
    ],
  });
}

function fromTableToTable(after: string, button: string): Mistaken {
  const why = "You tell Bpâa Noi yourself how you want it.";
  const gotLost = "She laughs. One small word was missing: “not”.";
  return mistaken(seen(says.somebody("word-spicy"), "A man", "at the first table"), {
    believes: "You ordered it spicy.",
    situation: [
      "You sit at the last table, and the pan is loud. She asks again, and the other tables tell her your order.",
      "That is all Bpâa Noi hears.",
    ],
    answer: answer("not-spicy", { why }),
    to: "cook",
    nodded: [
      "“Spicy!”, the man has called.",
      large("Six chillies go into the pan. Your eyes are watering already."),
      go("Tell her after all"),
    ],
    tellsAfterAll: true,
    near: {
      right: "not-spicy",
      spoke: { tells: [gotLost, after], go: button },
      whenRight: [large("It came out right, for once."), after, go(button)],
    },
    instead: [
      "You sit at the last table, and the pan is loud. She asks again, and the other tables tell her your order.",
      "“Spicy!” calls a man at the first table. That is all Bpâa Noi hears.",
      answer("not-spicy", { why, asks: "What do you tell Bpâa Noi?" }),
      large(gotLost),
      after,
      go(button),
    ],
  });
}
