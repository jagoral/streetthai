import type { MapTopic } from "../types.ts";

/** This Topic has 23 phrases and its first Scene 7, the most that a Topic and a Scene can hold. */
export const streetFood: MapTopic = {
  id: "street-food",
  title: "Street food and drinks",
  access: "pass",
  time: "1 pm",
  promise: "Order it your way and fix what goes wrong.",
  bestKnown: "less-spicy",
  story:
    "Nat's friends leave, and you two go to Lek's for lunch. It is full, but there is space for two. You call Lek over, order your way, and find out how spicy “a little” is.",
  canSay: "You can order a meal and a cold drink, and say when the order is wrong, in Thai.",
  cultureNotes: [],
  scenes: [
    {
      id: "sit-down-and-choose",
      title: "Sit down and order",
      phrases: [
        {
          id: "menu-please",
          meaning: "Can I have the menu, please?",
          intent: "Ask for the menu after you sit down: ask for, menu, a little.",
          sentence: "statement",
          to: "vendor",
          verbs: ["ask-for"],
          warnings: [],
          replies: ["Here you are.", "The menu is on the wall."],
        },
        {
          id: "can-i-order",
          meaning: "I'd like to order, please.",
          intent:
            "Tell the stall that you are ready to order, in three short words: order, food, and the softening nɔ̀i.",
          hint: "The tip, in exactly these words: Call the vendor first with pîi, older sibling, and your polite word. Nɔ̀i means a little, but here it only softens the request.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: ["word-for-word", "register"],
          replies: ["Coming!", "What would you like?"],
          localUse:
            "People often call out the family word first. A raised hand and eye contact work too.",
        },
        {
          id: "whats-good",
          meaning: "What's good here?",
          intent: "Ask what the stall is known for.",
          sentence: "question",
          to: "vendor",
          verbs: ["have"],
          warnings: ["word-for-word"],
          replies: ["The holy basil is very good.", "Everything's good!"],
        },
        {
          id: "want-to-try-this",
          meaning: "I want to try this.",
          intent: "Point at a dish you do not know and say you want to try it.",
          sentence: "statement",
          to: "vendor",
          verbs: ["want"],
          warnings: [],
          replies: ["It's a bit spicy, OK?", "Good choice!"],
          cue: "You point at a dish that you don't know.",
        },
        {
          id: "one-pad-thai",
          meaning: "One pad thai, please.",
          intent:
            "Order one plate of a dish by its name, the same way as the iced coffee line: pad thai, plate, one. No word for ask for.",
          hint: "The tip, in exactly these words: Put another dish in place of pàt-tai. For a curry use tûai, bowl, and for khao soi use chaam, noodle bowl.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["Is that all?", "Shrimp or pork?"],
          swapIn: "another dish from the Word Set Thai dishes",
        },
        {
          id: "less-oil",
          meaning: "A bit less oil, please.",
          intent:
            "Ask for a stir-fry or fried rice with less oil: oil, not much, a little. The same pattern as 'A bit less spicy, please.', with no verb and no opening request word.",
          hint: "Keep the line and the Word Meanings. The tip, in exactly these words: Say it when you order, before the cook starts. The second reply is friendly: this one is already made, so it cannot change.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["Sure.", "This one's already made."],
        },
        {
          id: "more-vegetables",
          meaning: "Lots of vegetables, please.",
          intent:
            "Ask for plenty of vegetables in noodle soup or stir-fried noodles: may I have, vegetables, a lot, said twice. Not the word for adding, which can mean a paid extra.",
          hint: "Keep the line and the Word Meanings. The tip, in exactly these words: A little more is often free. A lot more can cost a little extra. The first reply says the price and checks that it is all right. The second reply is friendly: the vegetables are nearly gone.",
          sentence: "statement",
          to: "vendor",
          verbs: ["ask-for"],
          warnings: [],
          replies: ["It's five baht more, OK?", "This is all we have left."],
        },
      ],
    },
    {
      id: "order-it-your-way",
      title: "Order it your way",
      phrases: [
        {
          id: "less-spicy",
          meaning: "A bit less spicy, please.",
          intent:
            "Ordering a dish at a street food stall. Ask for the dish a bit less spicy, in the shortest polite form: start with the spice level, with no opening request word.",
          hint: "Keep the line, the Word Meanings and the replies. The second reply asks whether the learner wants it not spicy at all. The tip, in exactly these words: For no chili at all, say mâi sài prík.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["Sure, I can do that.", "Would you like no chili at all?"],
          localUse: "For people who do like some chili. It is still spicy.",
          moreLines: {
            situation: "At a food stall, right after ordering a dish that is cooked to order",
            onlyTaste: true,
            lines: [
              {
                id: "less-rice",
                meaning: "A bit less rice, please.",
                intent:
                  "Ask for less rice with chicken rice or stewed pork leg: rice, not much, a little. The same pattern as 'A bit less spicy, please.', with no verb and no opening request word.",
              },
              {
                id: "fewer-noodles",
                meaning: "Fewer noodles, please.",
                intent:
                  "Ask for fewer noodles in noodle soup or stir-fried noodles, in the shortest form people say at a stall: noodles, not much. Two words and the polite word, with no verb and no opening request word.",
              },
              {
                id: "no-skin",
                meaning: "No skin, please.",
                intent:
                  "Say that you do not want the skin, with chicken rice or stewed pork leg: not, want, skin. Not 'do not put in', because the skin is a part of the meat.",
              },
              {
                id: "no-fat",
                meaning: "No fat, please.",
                intent:
                  "Say that you do not want the fatty pieces, with stewed pork leg: not, want, fat. The same pattern as 'No skin, please.' It is about the pieces of meat, not about the oil in the pan.",
              },
              {
                id: "chicken-breast",
                meaning: "Chicken breast, please.",
                intent:
                  "Choose the breast at a stall for chicken rice or grilled chicken: take, chicken breast. The shortest respectful form, with no opening request word.",
              },
              {
                id: "no-rice",
                meaning: "No rice, please.",
                intent:
                  "Say that you do not want the rice that comes with a dish: not, want, rice. The same pattern as 'No skin, please.'",
              },
              {
                id: "no-pepper",
                meaning: "No pepper, please.",
                intent:
                  "Ask the cook to leave out the white pepper that is shaken over rice porridge: not, put in, pepper. The same pattern as 'No coriander, please.'",
              },
              {
                id: "sauce-on-the-side",
                meaning: "Sauce on the side, please.",
                intent:
                  "Ask for the dipping sauce in its own little bowl or bag, with chicken rice or fried chicken: separate, dipping sauce. Two words and the polite word. Not the word for the gravy poured over rice, and not the word for bottled sauce.",
              },
            ],
          },
        },
        {
          id: "can-eat-spicy",
          meaning: "I can eat spicy food.",
          intent: "Tell the cook you are fine with spicy food.",
          hint: "Keep the line, the Word Meanings and the replies. The tip: if they offer Thai spicy and you want less, say pèt nɔ́ɔi nɔ̀i. If you can't eat spicy food, say gin pèt mâi dâai.",
          sentence: "statement",
          to: "vendor",
          verbs: ["eat", "can"],
          warnings: ["word-for-word"],
          replies: ["Are you sure?", "Thai spicy?"],
          cue: "The cook asks, “Is spicy food OK for you?”",
        },
        {
          id: "fried-egg",
          meaning: "Add a fried egg, please.",
          intent:
            'Ordering a rice dish at a street food stall. Say "Add a fried egg, please." One reply says "We don\'t have any."',
          hint: "The tip teaches the answer to the second reply: sùk for well done, mâi sùk for runny.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["We don't have any.", "Do you want it well done or runny?"],
          moreLines: {
            situation: "At a food stall, right after ordering a dish that is cooked to order",
            lines: [
              {
                id: "more-minced-pork",
                meaning: "More minced pork, please.",
                intent:
                  "Ask for more minced pork on the plate or in the bowl, as a paid extra: add, minced pork. The same pattern as 'Add a fried egg, please.', with no opening request word. Name the minced pork in full, because the plain word for pork can bring sliced pork.",
              },
              {
                id: "more-chicken",
                meaning: "More chicken, please.",
                intent:
                  "Ask for more chicken on the plate or in the bowl, as a paid extra: add, chicken. The same pattern as 'Add a fried egg, please.', with no opening request word.",
              },
              {
                id: "more-crispy-pork",
                meaning: "More crispy pork, please.",
                intent:
                  "Ask for more crispy pork on the plate or in the bowl, as a paid extra: add, crispy pork. The same pattern as 'Add a fried egg, please.', with no opening request word.",
              },
              {
                id: "more-beef",
                meaning: "More beef, please.",
                intent:
                  "Ask for more beef on the plate or in the bowl, as a paid extra: add, beef. The same pattern as 'Add a fried egg, please.', with no opening request word. At a stall the everyday word for meat means beef.",
              },
              {
                id: "more-shrimp",
                meaning: "More shrimp, please.",
                intent:
                  "Ask for more shrimp on the plate or in the bowl, as a paid extra: add, shrimp. The same pattern as 'Add a fried egg, please.', with no opening request word.",
              },
              {
                id: "boiled-egg",
                meaning: "A boiled egg, please.",
                intent:
                  "Choose a boiled egg with stewed pork leg or noodle soup, where the stall has them ready: take, boiled egg. The shortest respectful form, with no opening request word.",
              },
            ],
          },
        },
        {
          id: "no-coriander",
          meaning: "No coriander, please.",
          intent: 'Ordering noodles or soup at a street food stall. Say "No coriander, please."',
          sentence: "statement",
          to: "vendor",
          verbs: ["put-in"],
          warnings: [],
          replies: ["Is spring onion okay?", "I've already put it in."],
        },
        {
          id: "holy-basil-and-egg",
          meaning: "Holy basil with minced pork and a fried egg, please.",
          intent:
            "Order the best-known lunch in Thailand the way locals do: only the names, holy basil, minced pork, fried egg. No word for stir-fry, no opening request word and no count.",
          hint: "The tip, in exactly these words: It usually comes spicy. If you do not want that, add mâi pèt, not spicy.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["How spicy?", "Eat here or take away?"],
        },
        {
          id: "order-holy-basil",
          meaning: "Holy basil stir-fry with minced pork, no chili, and a fried egg, please.",
          fullerVersionOf: "holy-basil-and-egg",
          intent:
            'Ordering a whole dish with changes, in one sentence, at a street food stall. Say "Holy basil stir-fry with minced pork, no chili, and a fried egg, please." as one order: the dish, then no chili, then add a fried egg, with no opening request word and no count.',
          sentence: "statement",
          to: "vendor",
          verbs: ["put-in"],
          warnings: [],
          replies: ["Sure, just a moment.", "No chili at all, right?"],
        },
        {
          id: "thats-all",
          meaning: "That's all, thanks.",
          intent: "End an order: nothing else.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["Just a moment.", "Anything to drink?"],
          cue: "The seller asks if you want anything else.",
        },
      ],
    },
    {
      id: "coffee-and-cold-drinks",
      title: "Coffee and cold drinks",
      phrases: [
        {
          id: "iced-coffee",
          meaning: "One iced coffee, please.",
          intent: "Order one glass of iced coffee.",
          hint: "Keep the line, the Word Meanings and the replies. The tip: at a stall it usually comes sweet and milky. For black, say gaa-fɛɛ dam yen, and add mâi sài nám-dtaan for no sugar.",
          sentence: "statement",
          to: "vendor",
          verbs: ["ask-for"],
          warnings: ["word-for-word"],
          replies: ["How sweet?", "With milk?"],
          swapIn: "hot coffee or any drink from the Coffee Word Set",
        },
        {
          id: "no-sugar",
          meaning: "Don't add sugar, please.",
          intent: "Ordering an iced coffee or tea. Ask the seller not to put sugar in.",
          hint: "Keep the line, the Word Meanings and the replies. The tip, in exactly these words: Say it as you order. Milky iced coffee and tea often have sweet condensed milk, and sellers may still add it.",
          sentence: "statement",
          to: "vendor",
          verbs: ["put-in"],
          warnings: [],
          replies: ["Do you want milk in it?", "This one is already sweet."],
          swapIn: "milk or condensed milk",
        },
        {
          id: "less-ice",
          meaning: "Less ice, please.",
          intent: 'Ordering an iced drink. Say "Less ice, please."',
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["Is this much okay?", "This glass has less ice."],
        },
        {
          id: "one-more-please",
          meaning: "One more, please.",
          intent:
            "Order one more glass of what you are drinking: ask for, more, and the word that counts glasses.",
          hint: "Three short words. No number is needed, because the counting word alone means one. The tip: for one more plate, use the word that counts plates instead of the one for glasses.",
          sentence: "statement",
          to: "vendor",
          verbs: ["ask-for"],
          warnings: ["word-for-word"],
          replies: ["The same again?", "Sure, one moment."],
          cue: "You finish your drink and are still thirsty.",
        },
        {
          id: "same-again",
          meaning: "Same again, please.",
          intent:
            "Order the same thing as before: another round now, or your usual dish on the next visit.",
          sentence: "statement",
          to: "vendor",
          verbs: ["take"],
          warnings: ["word-for-word"],
          replies: ["Less sweet, right?", "Sure, one moment."],
          cue: "You finish a drink, and the seller asks what you want next.",
          localUse: "On a first visit, point at your glass or plate.",
        },
      ],
    },
    {
      id: "at-the-table",
      title: "At the table",
      phrases: [
        {
          id: "food-not-here",
          meaning: "My food hasn't come yet.",
          intent: "Say politely that you are still waiting, without blaming anyone.",
          hint: "The reply that says sorry is a full, polite apology from restaurant staff.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["What did you order?", "Sorry, just a moment."],
        },
        {
          id: "too-spicy",
          meaning: "It's a bit too spicy.",
          intent:
            'Say kindly that a dish is hotter than you like. The same pattern as "It is a bit expensive": the word, too much, a little.',
          hint: "The tip, in exactly these words: Pèt bpai means too spicy. To order it milder, say pèt nɔ́ɔi nɔ̀i instead, which means a bit less spicy.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: [],
          replies: ["Would you like some water?", "I only put in one chili!"],
        },
        {
          id: "not-my-order",
          meaning: "I didn't order this.",
          intent:
            "Say that a wrong dish has arrived, in the short everyday line: this thing, did not order. Nothing else.",
          hint: "The tip, in exactly these words: Point at the dish and do not start eating it.",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: ["word-for-word"],
          replies: ["Oh, sorry about that!", "What did you order?"],
        },
        {
          id: "didnt-order-this",
          meaning: "Excuse me, I didn't order this.",
          fullerVersionOf: "not-my-order",
          intent:
            'Say kindly that a wrong dish has arrived, without blaming anyone. Open softly, with the everyday "excuse me". Beware: the word that means "can" after a verb means "did" before one.',
          hint: "Keep the line, the Word Meanings and the replies. The tip, in exactly these words: The softer version. To an older person or a stranger, say your polite word after ná too: kɔ̌ɔ-tôot ná kráp (women: ná ká).",
          sentence: "statement",
          to: "vendor",
          verbs: [],
          warnings: ["word-for-word", "register"],
          replies: ["Oh, sorry! What did you order?", "It's for the next table."],
          localUse: "Said with a smile, it is a small mix-up and nobody loses face.",
        },
      ],
    },
  ],
};
