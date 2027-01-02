import {
  answer,
  at,
  beat,
  bigTalkHere,
  choose,
  closed,
  deed,
  extra,
  firstOf,
  go,
  ifRecorded,
  lengths,
  lineOf,
  listenFirst,
  mistaken,
  note,
  plate,
  returnsHere,
  says,
  servedWord,
  told,
  when,
  withEnglish,
  word,
  you,
  type Deed,
  type EveningScript,
} from "../script.ts";
import {
  dinnerForTheDriver,
  eatenWithPloy,
  eatenWithTheCook,
  firstDinner,
  mealBefore,
  tiredWithGolf,
  weekendWithGolf,
} from "./day-questions.ts";
import { firstTalk, firstTalkWith, landladyKnows } from "./first-talks.ts";

const likeIt = ["like-it-a-lot", "yes-i-like-it"] as const;
const hereItIs = ["brought-you-something", "yes-please#2"] as const;
const thanksALot = ["brought-you-something#1", "thank-you#1"] as const;
const notSpicyReady = firstOf(
  [says.cook("not-spicy-ready")],
  [says.cook("smells-so-good#1"), "“The not-spicy one is ready!”"],
  ["“The not-spicy one is ready!” calls Bpâa Noi."],
);
const letsGo = ["lets-go-eat#1", "build-go"] as const;

const herQuestion = ["She is your landlady. You ask her who told her about you."] as const;

function hungryPloy(situation: string): Deed {
  return deed(says.ploy("not-yet-hungry"), {
    situation,
    fits: "Give her one",
    other: "Go on working",
    otherwise: [
      withEnglish(says.ploy("not-yet-hungry")),
      "Now you hear her stomach, too.",
      go("Give her a bag"),
    ],
  });
}

const whoToldTheCook = choose("who-told-the-cook", "Who told her that?", {
  golf: "Golf",
  landlady: "Your landlady",
});

const toldGolf = choose("told-golf", "Do you tell Golf about the warm box?", {
  tell: "Tell him",
  keep: "Keep it to yourself",
});

const married = choose("married", "What do you tell her?", {
  yes: "Yes, I am.",
  no: "No, not yet.",
  secret: "I'd rather not say.",
});

const envelope = choose("envelope", "Who tells everything on? Your answer goes into an envelope.", {
  landlady: "The landlady",
  cook: "Bpâa Noi",
  driver: "Lung Chai",
});

const whoPasses = told`Who passes everything on? ${word(envelope, "Nobody")}.`;
const wrongName = [
  go("Open your envelope"),
  whoPasses,
  "It wasn't her. It was the one who never says a word.",
] as const;

export const evenings: readonly EveningScript[] = [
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
    gecko: "You pay the rent. I live here. It works.",
  },
  {
    evening: 2,
    place: "door",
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
      "So find it out yourself: tell something to one person only.",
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
              "In the evening you order the same again at the stall. She puts a plate in front of you.",
            ],
            believes: "You ordered what is on this plate.",
            spoke: { tells: "She laughs, and takes it back.", go: "Eat and go home" },
            nodded: {
              tells: told`So tonight you eat ${servedWord}.`,
              go: told`${servedWord} is fine`,
            },
          }),
        ],
      }),
    ],
    opens: {
      question: "Who will know it next time?",
      recap: "You told Ploy what you had eaten, and nobody else.",
      done: "Only Ploy heard what you had before.",
    },
    gecko: "I was asked what I do for a living. I said yes.",
  },
  {
    evening: 3,
    place: "door",
    teaches: [likeIt, "eaten-yet"],
    answer: [
      "A knock. It is Golf, from next door. You have never met him.",
      says.golf(hereItIs, "“I've brought you something,” he says."),
      "It is a mango.",
      told`He knows that you had ${word(firstDinner, "dinner")}. In his version you had only half of it.`,
      "So you sit down and eat the mango together. Tell him how you like it.",
      you(likeIt),
      says.golf(["like-it-a-lot#1", "yes-i-like-it#2"]),
    ],
    youAsk: [
      "He is eating faster than you.",
      you("eaten-yet", "Ask him:"),
      says.golf("eaten-yet#2"),
      "So he eats more than half of it.",
    ],
    opens: {
      turns: [extra("He goes back to his room. Somebody on the stairs has heard you.")],
      question: "What did the street make of it?",
      recap: "Golf brought you a mango, and you told him that you like it a lot.",
      last: "Golf brought you mango, and you told him:",
      said: "like-it-a-lot",
    },
  },
  {
    evening: 4,
    place: "door",
    whole: [
      mistaken(says.landlady("dont-you-like-mango"), {
        believes: "You don't like mango.",
        situation: ["She stands at your door."],
        answer: answer(likeIt, { why: "You told Golf something else." }),
        nodded: [
          says.landlady("what-a-pity", "“What a pity!” she says."),
          "She goes upstairs again. There was a bag in her hand.",
          go("Shut the door"),
          "Golf tells her better.",
        ],
        instead: [
          says.landlady("yes-i-have#1", "“Did you like it?” asks your landlady."),
          "She means the mango from Golf.",
          answer(likeIt),
        ],
      }),
      "An hour later three bags hang outside your door. All mango.",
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
          "She has eaten half of it already.",
        ],
        long: [
          hungryPloy("You have four bags of mango with you."),
          "Ploy is hungry. Say it as your landlady did.",
          you(hereItIs),
          says.ploy(thanksALot),
          "She has eaten half of it already.",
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
      "Thump. Thump.",
      go("Good night"),
    ],
    opens: {
      question: "What is Golf hiding in there?",
      recap: "Golf shut his door. Thump. Thump.",
      done: "The mango is back where it came from.",
      keepsQuiet: ["golf"],
    },
    gecko: "I have enemies. One is a slipper.",
  },
  {
    evening: 5,
    place: "boxing",
    whole: [
      says.golf("core-learning-muay-thai", "Golf is learning Muay Thai."),
      "It was his first class, and somebody beat him.",
      says.golf("shes-nine", "She is nine."),
      go("Sit down beside him"),
      beat("your-day"),
      lengths({ short: [], long: [], longest: [extra(weekendWithGolf)] }),
      tiredWithGolf,
      beat("you-ask"),
      you("and-you", "Ask him back:"),
      lengths({
        short: [],
        long: [
          says.golf("im-good#2"),
          "He knows that you have only just come home. Your dinner is still in your bag.",
          you("not-yet-hungry"),
        ],
      }),
      deed(says.golf("leg-hurts", "“My leg hurts,” he says."), {
        fits: "Let him rest",
        other: "Take him for a walk",
        otherwise: [
          says.golf("that-hurts", "“Ow!” he says."),
          "On the second step he sits down again.",
          go("Let him rest"),
        ],
      }),
      beat("comes-back"),
      "His leg hurts, so he rests. You were at the market after work, and one of your bags is for him.",
      answer(hereItIs),
      says.golf(thanksALot),
      "His leg hurts a little less already.",
      returnsHere,
      lengths({
        short: [],
        long: [
          at("door"),
          "Your landlady comes up the stairs. She has seen your bag from the market.",
          mistaken(says.landlady("eaten-already#1"), {
            believes: "You have eaten already.",
            situation: [],
            answer: answer("not-yet-hungry"),
            nodded: ["But she hears your stomach."],
            instead: [],
          }),
          says.landlady("not-yet-hungry#1", "“Come and eat!” she says."),
        ],
      }),
      go("Good night"),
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
    place: "stall",
    teaches: [letsGo, "delicious"],
    answer: [
      "Until noon. Bpâa Noi, the cook at the corner, calls across the whole street.",
      says.cook("fell-off-scooter#1", "“Where does it hurt?”"),
      "She means Golf. In her version the girl was seven.",
    ],
    opens: {
      turns: [
        "So you set a trap.",
        "Only Golf hears that you had noodles. Only the landlady hears that you had soup.",
      ],
      question: "Which story comes back?",
      recap: "You told Golf that you had noodles, and your landlady that you had soup.",
      keepsQuiet: ["golf", "landlady"],
    },
  },
  {
    evening: 7,
    place: "stall",
    answer: [
      says.cook("i-hear-you-had-noodles", "Bpâa Noi has heard that you went for noodles."),
      "Noodles! So it came from Golf.",
      "He says what Ploy said: he has told nobody. Nobody who would tell it on.",
    ],
    opens: {
      turns: [
        "You order at the stall.",
        you("not-spicy"),
        says.cook("eat-here#2"),
        "She doesn't ask for your name.",
      ],
      question: "What will she call when your food is ready?",
      recap: "You ordered at the stall, and Bpâa Noi didn't ask for your name.",
    },
    afterAway: [
      {
        afterDays: 7,
        place: "stall",
        whole: [
          "The street has decided where you were.",
          "Up north. You bought a boat there.",
          go("Sit down"),
          says.cook("eat-here#2"),
          "She pulls out a stool for you.",
          you("thank-you"),
          closed(says.cook("i-hear-you-had-noodles", "She has heard that you went for noodles.")),
          "Golf heard noodles from you, and your landlady heard soup. Now listen to the cook.",
          whoToldTheCook,
          withEnglish(says.cook("i-hear-you-had-noodles", "Noodles, she says.")),
          "So it came from Golf.",
          "He told nobody, he says. Almost nobody.",
          go("Sit a little longer"),
          beat("your-day"),
          eatenWithTheCook,
          beat("comes-back"),
          returnsHere,
          beat("you-ask"),
          "She has cooked for everybody, all day.",
          listenFirst(["are-you-tired", "eaten-yet"], "Listen first, then ask her:"),
          says.cook(["are-you-tired#2", "eaten-already"]),
          "And there is a plate in front of you.",
          "You didn't order anything.",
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
    whole: [
      notSpicyReady,
      "You had ordered: not spicy. She called it across four tables, last night.",
      "That is you now. Before, you were the foreigner.",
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
      "In the evening she calls it again. But you have your food already.",
      "Nobody answers. Somebody coughs.",
      go("Good night"),
    ],
    opens: {
      question: "Who doesn't want to be the not-spicy one?",
      recap: "Bpâa Noi called “the not-spicy one” twice, and somebody coughed.",
      done: "Lunch with Ploy waits for you.",
    },
    gecko: "You opened the fridge three times tonight. Nobody had moved in.",
  },
  {
    evening: 9,
    place: "motorbike",
    answer: [
      "The cough takes you home. It is Lung Chai, with the motorbike.",
      "A warm box hangs on his handlebar. It isn't spicy at all.",
      says.driver("can-eat-spicy", "He can eat spicy food, he says."),
      "You didn't ask.",
    ],
    opens: {
      turns: ["Now you know something that nobody knows.", toldGolf],
      question: "Is it all over the street tomorrow?",
      recap: "Lung Chai eats not spicy, and you are the only one who knows it.",
      keepsQuiet: ["golf"],
    },
    afterAway: [
      {
        afterDays: 21,
        place: "stall",
        whole: [
          says.cook(["not-spicy-back", "long-time-no-see"], "“The not-spicy one is back!”"),
          "That is you. She pushes a stool towards you.",
          you("thank-you"),
          at("dinner"),
          "Somebody else here eats not spicy too.",
          "But nobody is allowed to know.",
          go("Look who it is"),
          at("motorbike"),
          says.driver("can-eat-spicy", "He can eat spicy food, says Lung Chai."),
          "Lung Chai drives you home on his motorbike.",
          "You didn't ask.",
          go("Ask him something else"),
          beat("comes-back"),
          returnsHere,
          beat("you-ask"),
          at("traffic"),
          "A red light.",
          listenFirst("eaten-yet", "Listen first, then ask him:"),
          says.driver("eaten-already"),
          "He doesn't say what.",
          "But you can guess: not spicy.",
          go("Keep it to yourself"),
        ],
        opens: {
          question: "Will the whole street know it next time?",
          recap: "Lung Chai eats not spicy, and you are the only one who knows it.",
          done: "You have a secret of Lung Chai's.",
          keepsQuiet: ["golf"],
        },
        gecko: "You were away? I thought you were in the kitchen.",
      },
    ],
  },
  {
    evening: 10,
    place: "stall",
    answer: [
      "No. Not a word, anywhere.",
      when(toldGolf, {
        tell: [
          "You told Golf.",
          says.golf("dont-think-so", "He doesn't think so."),
          "And then he forgot it.",
        ],
        keep: ["You told nobody.", says.golf("so-hot-today"), "He talks about the heat."],
        unknown: [],
      }),
      extra("Only Bpâa Noi looks at you for a moment. She cooks for him."),
    ],
    opens: {
      turns: [
        at("door"),
        "Keys jingle.",
        says.landlady("are-you-married", "Your landlady asks whether you are married."),
        extra(note("Older people in Thailand often ask this early. It is only interest.")),
        married,
        when(married, {
          yes: [extra(you("im-married"))],
          no: [extra(you("not-married-yet"))],
          secret: [],
          unknown: [],
        }),
      ],
      question: "Who knows it first, and what do they do with it?",
      recap: "Your landlady asked whether you are married.",
    },
  },
  {
    evening: 11,
    place: "stall",
    answer: [
      "Bpâa Noi, after eleven minutes.",
      says.cook("eat-here#2"),
      when(married, {
        yes: ["Two bowls stand there for you, because you are married."],
        no: ["One bowl stands there for you, and it is very full, because you aren't married."],
        secret: ["Two bowls stand there, and one is empty. She wants to be on the safe side."],
        unknown: ["A very full bowl stands there for you."],
      }),
      extra(
        "So it is the landlady! She only laughs.",
        note("“Walls have ears, doors have gaps” is a Thai saying, too."),
      ),
    ],
    opens: {
      turns: [
        at("motorbike"),
        "There is one person whom you haven't asked, because he never says anything.",
      ],
      question: "What does Lung Chai say?",
      recap: "You wanted to ask Lung Chai who tells everything on.",
      keepsQuiet: ["driver"],
    },
    gecko: "Eleven minutes, for a whole street. I need that for one moth.",
  },
  {
    evening: 12,
    place: "rain",
    answer: [
      says.driver("dont-know"),
      "He never passes anything on, he says, and you believe him at once.",
      "It rains, and everybody stands under the green umbrella.",
      extra(
        says.cook("where-off-to"),
        "They ask Lung Chai every day, and every day he only laughs.",
      ),
    ],
    opens: {
      turns: ["In front of you stands a bowl that you didn't order."],
      question: "Why are they all so quiet?",
      recap: "It rained, and a bowl that you hadn't ordered stood in front of you.",
      keepsQuiet: ["cook", "driver"],
    },
  },
  {
    evening: 13,
    place: "dinner",
    answer: [
      "You are new, and they want to see what you do.",
      says.golf("delicious"),
      "They all say that. Then they all order more rice. And you?",
      you(["core-delicious-but-spicy", "too-spicy", "delicious"]),
    ],
    opens: {
      turns: ["The pan stops."],
      question: "Did you say something wrong?",
      recap: "You told Bpâa Noi that her soup was spicy, and her pan stopped.",
    },
  },
  {
    evening: 14,
    place: "stall",
    answer: [
      "No. She only wanted to hear it once more.",
      says.cook(["core-try-this-one", "never-eaten-durian#1"], "“Try this one,” she says."),
      "One chili less. From now on you taste first.",
      extra("An hour later the whole street knows it. In their version you stood on the chair."),
    ],
    opens: {
      turns: ["Three are left: the landlady, Bpâa Noi and Lung Chai.", envelope],
      question: "Who tells everything on?",
      recap: "You put a name into an envelope: who tells everything on?",
      keepsQuiet: ["driver"],
    },
  },
  {
    evening: 15,
    place: "door",
    answer: [
      "Not the landlady. She heard it last, and she is cross about that.",
      says.landlady("really", "“Really?” she says, and nothing more."),
    ],
    opens: {
      turns: ["So two are left. One never stops talking, and one never says a word."],
      question: "So it's Bpâa Noi, isn't it?",
      recap: "It wasn't the landlady. Bpâa Noi and Lung Chai were left.",
      keepsQuiet: ["cook", "driver"],
    },
  },
  {
    evening: 16,
    place: "lunch-four",
    answer: [
      "Lunch for four. Ploy brings Mint and Beam, and you ask them.",
      "Bpâa Noi, who else, says Mint. Ploy nods.",
      "Only Beam smiles, and he says nothing.",
    ],
    opens: {
      turns: [
        extra(
          note("Friends often order several dishes for the middle, and everybody takes a little."),
          "Mint ordered for everybody. Nobody asked what she would like herself.",
        ),
      ],
      question: "What does Beam know?",
      recap: "You asked who tells everything on, and only Beam smiled.",
      keepsQuiet: ["driver"],
    },
  },
  {
    evening: 17,
    place: "lunch-four",
    whole: [
      lengths({
        short: [],
        long: [
          says.beam("why#2", "“No reason,” says Beam."),
          "At lunch you ask who passes everything on. Everybody says a name. Beam only smiles, and you ask him why.",
          "He knows something.",
          go("Leave the table"),
          at("motorbike"),
          says.driver("where-off-to"),
          "After work you want to see a new shop. You show him the map.",
          answer("to-this-place"),
        ],
      }),
      beat("comes-back"),
      at("traffic"),
      "A red light.",
      returnsHere,
      beat("you-ask"),
      "It is late, and he has been driving all day.",
      answer("eaten-yet", { asks: "What do you ask him?" }),
      beat("your-day"),
      dinnerForTheDriver,
      beat("stays-open"),
      at("stall"),
      "Late in the evening you come past the stall. Four tables are full, and everybody is listening.",
      go("Stand still"),
      "Somebody is on the phone in the dark, very quietly. You catch a few words.",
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
      at("motorbike"),
      "There is no phone. Lung Chai tells it to his motorbike.",
      "You all tell him something at the red light. And at night four tables listen.",
      when(envelope, {
        landlady: wrongName,
        cook: wrongName,
        driver: [
          go("Open your envelope"),
          whoPasses,
          "You knew it. And you told him everything all the same.",
        ],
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
