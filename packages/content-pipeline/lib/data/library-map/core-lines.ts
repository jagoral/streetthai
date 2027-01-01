import type { CoreLine, CoreUse } from "./types.ts";

export const coreLines: readonly CoreLine[] = [
  {
    id: "core-do-you-have-water",
    meaning: "Do you have water?",
    sentence: "question",
    situation: "You stop at a small stall on a hot day and see no bottles. You ask the seller.",
    intent:
      "Ask whether the seller has water, with nothing but the words for have, water and the yes-or-no question word.",
  },
  {
    id: "core-what-to-eat",
    meaning: "What do you want to eat?",
    sentence: "question",
    situation:
      "You and a friend are choosing a place for dinner. You ask what your friend feels like.",
    intent:
      "Ask what your friend wants to eat, with nothing but the words for want to, eat and what. Leave out the word for rice or meal here, because the word for what stands in its place.",
  },
  {
    id: "core-where-are-you-going",
    meaning: "Where are you going?",
    sentence: "question",
    situation:
      "You meet a neighbour who is a little older than you, on the stairs of your building. It is a friendly hello.",
    intent:
      "Ask where the neighbour is going, with nothing but the word for you to somebody a little older, then go and where. Use the short where that everyday Thai says after go, because the long form sounds stiff there.",
  },
  {
    id: "core-who-going-with",
    meaning: "Who are you going with?",
    sentence: "question",
    situation:
      "A friend tells you about a trip to the islands next week. You ask who else is on it.",
    intent: "Ask who your friend is going with, with nothing but the words for go, with and who.",
  },
  {
    id: "core-who-is-coming",
    meaning: "Who is coming?",
    sentence: "question",
    situation:
      "A friend you live with says that somebody is coming for dinner tonight. You ask who.",
    intent:
      "Ask who is going to come, with nothing but the words for who, will and come. The word for will stays, because without it the line asks who has come.",
  },
  {
    id: "core-who-waiting-for",
    meaning: "Who are you waiting for?",
    sentence: "question",
    situation: "You see a friend standing alone in front of a café and stop to talk.",
    intent: "Ask who your friend is waiting for, with nothing but the words for wait and who.",
  },
  {
    id: "core-why-not-going",
    meaning: "Why aren't you going?",
    sentence: "question",
    situation:
      "Your friends are all going to the sea, and one of them says that they are staying home. You are curious and friendly.",
    intent:
      "Ask a friend why they are not going, with nothing but the words for why, not and go and the small friendly word at the end that makes the question warm and not a demand to explain.",
  },
  {
    id: "core-why-learning-thai",
    meaning: "Why are you learning Thai?",
    sentence: "question",
    situation: "You sit next to another foreigner in a Thai class and want to get to know them.",
    intent:
      "Ask somebody why they are learning Thai, with nothing but the words for why, learn and the Thai language and the short linking word after why that makes the question curious and friendly.",
  },
  {
    id: "core-when-go-back",
    meaning: "When do you go back?",
    sentence: "question",
    situation: "A friend from home is visiting you in Thailand. You ask when their holiday ends.",
    intent:
      "Ask when your friend goes back, with nothing but the words for go back and when. Use the word for when, not the one for which day or what time.",
  },
  {
    id: "core-when-are-you-free",
    meaning: "When are you free?",
    sentence: "question",
    situation:
      "You want to have a coffee with a Thai friend and look for a day that suits both of you.",
    intent:
      "Ask when your friend is free, with nothing but the words for free and when. Use the word for when, not the one for which day or what time.",
  },
  {
    id: "core-when-finished",
    meaning: "When will it be finished?",
    sentence: "question",
    situation: "You leave a pair of trousers with a tailor to have them made shorter.",
    intent:
      "Ask when the work will be finished, with nothing but the words for finished and when. Use the word for when, not the one for what time.",
  },
  {
    id: "core-what-time-meet",
    meaning: "What time do we meet?",
    sentence: "question",
    situation:
      "You and a friend have agreed to go to a market tomorrow. Only the time is still open.",
    intent:
      "Ask what time you meet, with nothing but the words for meet, each other and what time.",
  },
  {
    id: "core-how-to-use-it",
    meaning: "How do I use it?",
    sentence: "question",
    situation:
      "You stand in front of a washing machine in a laundry shop and ask the person next to you.",
    intent: "Ask how to use the thing in front of you, with nothing but the words for use and how.",
  },
  {
    id: "core-how-to-eat-this",
    meaning: "How do you eat this?",
    sentence: "question",
    situation:
      "A friend gives you a snack wrapped in a banana leaf. You have never seen one and do not know how to start.",
    intent: "Ask how people eat this, with nothing but the words for this one, eat and how.",
  },
  {
    id: "core-how-much-for-two",
    meaning: "How much for two?",
    sentence: "question",
    situation:
      "You like the little fridge magnets at a market stall and think of taking two of them.",
    intent:
      "Ask what two of them cost together, with nothing but the words for two, thing (for counting) and how much.",
  },
  {
    id: "core-how-much-water",
    meaning: "How much is the water?",
    sentence: "question",
    situation:
      "You take a bottle of water out of the fridge of a small shop. It has no price on it.",
    intent:
      "Ask what the water costs, with nothing but the words for water and how much. No word for bottle.",
  },
  {
    id: "core-how-many-nights",
    meaning: "How many nights?",
    sentence: "question",
    situation:
      "A friend tells you that they have booked a hotel by the sea. You ask how long they are staying.",
    intent:
      "Ask for how many nights, with nothing but the words for how many and night (for counting).",
  },
  {
    id: "core-this-shop-right",
    meaning: "This shop, right?",
    sentence: "question",
    situation:
      "A friend has told you about a good noodle shop. You stand in front of one together and want to be sure.",
    intent:
      "Ask whether this is the shop your friend meant, with nothing but the words for shop, this, right (correct) and the yes-or-no question word.",
  },
  {
    id: "core-is-that-right",
    meaning: "Is that right?",
    sentence: "question",
    situation:
      "A local has explained the way to you. You say it again in your own words and then check.",
    intent:
      "Ask whether what you have just said is correct, with nothing but the word for right, yes (correct) and the yes-or-no question word.",
  },
  {
    id: "core-not-this-one",
    meaning: "Not this one",
    sentence: "statement",
    situation:
      "At a market stall the seller hands you a different shirt from the one you pointed at.",
    intent:
      "Say that this is not the one you mean, with nothing but the words for not, right (correct) and this one. A shirt has the counting word for clothes. Use the word for right, yes (correct), and not the one for not wanting a thing.",
  },
  {
    id: "core-cant-go",
    meaning: "I can't go",
    sentence: "statement",
    situation: "A friend invites you to a party on Saturday. You have other plans.",
    intent:
      "Say that going is not possible for you, with nothing but the words for go, not and can, in the order that Thai has for cannot. Leave out the word for I.",
  },
  {
    id: "core-dont-want-it",
    meaning: "I don't want it",
    sentence: "statement",
    situation: "A seller on the beach holds out a hat to you. You do not need one.",
    intent:
      "Say that you do not want the thing that somebody offers, with nothing but the words for not and take, want (a thing).",
  },
  {
    id: "core-already-bought-it",
    meaning: "I've already bought it",
    sentence: "statement",
    situation:
      "A friend is at the shop and asks whether to bring you a phone charger. You got one this morning.",
    intent: "Say that you have bought it already, with nothing but the words for buy and already.",
  },
  {
    id: "core-havent-eaten-yet",
    meaning: "I haven't eaten yet",
    sentence: "statement",
    situation: "It is two in the afternoon. A friend at work asks whether you have had lunch.",
    intent:
      "Say that you have not eaten yet, with nothing but the words for not yet, eat and rice or meal, and what Thai needs to say that it has not happened so far. It must not sound as if you do not want to eat now.",
  },
  {
    id: "core-ever-eaten-this",
    meaning: "Have you ever eaten this?",
    sentence: "question",
    situation: "You walk through a market with a friend and point at a fruit that is new to you.",
    intent:
      "Ask whether your friend has ever eaten this, with nothing but the words for ever (have done), eat, this one and the yes-or-no question word.",
  },
  {
    id: "core-been-there-already",
    meaning: "I've been there already",
    sentence: "statement",
    situation: "A friend suggests a temple for Sunday. You visited it last month.",
    intent:
      "Say that you have been there before, with nothing but the words for ever (have done), go and already.",
  },
  {
    id: "core-never-been-there",
    meaning: "I've never been there",
    sentence: "statement",
    situation: "A Thai friend talks about an island in the south and asks whether you know it.",
    intent:
      "Say that you have never been there, with nothing but the words for not, ever (have done) and go. Keep the word for go, because the app already has the line without it.",
  },
  {
    id: "core-me-too-please",
    meaning: "I'll have one too, please",
    sentence: "statement",
    situation:
      "You sit in a café with a friend. Your friend orders an iced coffee, and you want the same.",
    intent:
      'Say that you want one too, with nothing but the words for take, want (a thing) and also. Use the word for also that stands at the end of a line, as in go too, and not the word for the same, which our line "Me too!" has. Leave out the word for I.',
  },
  {
    id: "core-this-one-too",
    meaning: "This one too, please",
    sentence: "statement",
    situation:
      "You are paying at a market stall and see one more thing that you want. You hand it to the seller.",
    intent:
      "Say that you take this one as well, with nothing but the words for this one and also. Use the word for also that stands at the end of a line, as in go too, and not the word for the same.",
  },
  {
    id: "core-want-to-go-too",
    meaning: "I want to go too",
    sentence: "statement",
    situation: "Two friends talk about a concert on Friday. It sounds good to you.",
    intent:
      "Say that you want to go as well, with nothing but the words for want to, go and also. Use the word for also that stands at the end of a line, as in go too, and not the word for the same.",
  },
  {
    id: "core-chicken-and-pork",
    meaning: "chicken and pork",
    sentence: "statement",
    situation: "You are going to grill with friends. Somebody asks what you have bought.",
    intent:
      "Name the two kinds of meat, with nothing but the words for chicken, and (between two things) and pork. These are a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-eating-with-a-friend",
    meaning: "I'm eating with a friend",
    sentence: "statement",
    situation:
      "Your partner calls in the evening and asks what you are doing. You sit in a restaurant.",
    intent:
      "Say that you are having a meal with a friend, with nothing but the words for eat, rice or meal, with and friend. The word for meal comes directly after eat, because with the word for with between them it means eating side dishes.",
  },
  {
    id: "core-chicken-or-pork",
    meaning: "Chicken or pork?",
    sentence: "question",
    situation:
      "You order fried rice for yourself and a friend, and ask your friend which meat they want.",
    intent:
      "Ask which of the two your friend wants, with nothing but the words for chicken, or and pork.",
  },
  {
    id: "core-hot-or-iced",
    meaning: "Hot or iced?",
    sentence: "question",
    situation: "You are getting coffee for a friend and ask how they want it.",
    intent:
      "Ask whether your friend wants the coffee hot or iced, with nothing but the words for hot, or and iced, as people say them of drinks. No word for coffee.",
  },
  {
    id: "core-delicious-but-spicy",
    meaning: "It's delicious but spicy",
    sentence: "statement",
    situation: "You try a papaya salad, and a Thai friend asks how you like it.",
    intent:
      "Say that the food is delicious but spicy, with nothing but the words for delicious, but and spicy.",
  },
  {
    id: "core-want-to-go-but-cant",
    meaning: "I want to go but I can't",
    sentence: "statement",
    situation:
      "A friend invites you to a concert tonight. You would love to come, but you have no time.",
    intent:
      "Say that you want to go but cannot, with nothing but the words for want to, go, but, and then go, not and can. Leave out the word for I.",
  },
  {
    id: "core-beautiful-but-expensive",
    meaning: "It's beautiful but expensive",
    sentence: "statement",
    situation: "You look at a silk scarf in a shop with a friend and have just seen the price.",
    intent:
      "Say that the thing is beautiful but expensive, with nothing but the words for beautiful, but and expensive.",
  },
  {
    id: "core-because-its-raining",
    meaning: "Because it's raining",
    sentence: "statement",
    situation: "A friend on the phone asks why you are still at home.",
    intent:
      "Give the rain as the reason, with nothing but the words for because and for it is raining. It answers a question, so it starts with because.",
  },
  {
    id: "core-because-i-like-it",
    meaning: "Because I like it",
    sentence: "statement",
    situation: "A Thai friend asks why you eat at the same noodle shop every day.",
    intent:
      "Say that you do it because you like it, with nothing but the words for because and like. Leave out the words for I and it.",
  },
  {
    id: "core-cant-go-have-to-work",
    meaning: "I can't go because I have to work",
    sentence: "statement",
    situation: "Friends ask you to come to the sea on Friday. You work that day.",
    intent:
      "Say that you cannot go because you have to work, with nothing but the words for go, not, can, because, have to and work. Leave out the word for I.",
  },
  {
    id: "core-far-from-here",
    meaning: "Is it far from here?",
    sentence: "question",
    situation: "Somebody at your guesthouse tells you about a waterfall. You think of going there.",
    intent:
      "Ask whether the place is far from here, with nothing but the words for far, from, here and the yes-or-no question word.",
  },
  {
    id: "core-walked-from-home",
    meaning: "I walked from home",
    sentence: "statement",
    situation: "You arrive at a café, warm from the sun. Your friend asks how you got there.",
    intent:
      "Say that you came on foot from home, with nothing but the words for walk, come, from and home.",
  },
  {
    id: "core-just-one",
    meaning: "Just one, please",
    sentence: "statement",
    situation:
      "You buy a small souvenir, a key ring, at a night market. The seller holds up two and asks how many you want.",
    intent:
      'Say that you want only one, with nothing but the words for just, only, for thing (for counting) and for one or a single one. It must have the word for just, only that our line "That\'s all, thanks." starts with.',
  },
  {
    id: "core-only-two-days",
    meaning: "Only two days",
    sentence: "statement",
    situation:
      "You are in Chiang Mai for the weekend, and the driver asks how long you are staying.",
    intent:
      'Answer that it is only two days, with nothing but the words for just, only, two and day. Use the word for just, only that our line "That\'s all, thanks." starts with.',
  },
  {
    id: "core-go-ahead-and-eat",
    meaning: "Go ahead and eat",
    sentence: "statement",
    situation:
      "You put a plate of cut mango in front of a friend who visits you. Your friend is too polite to start.",
    intent:
      "Invite your friend to start eating, with nothing but the words for eat and go ahead. It is about the fruit on the table and no meal, so leave out the word for rice. Do not add the word for together.",
  },
  {
    id: "core-not-spicy-at-all",
    meaning: "It's not spicy at all",
    sentence: "statement",
    situation: "You try a curry that a friend has warned you about, and you find it mild.",
    intent:
      "Say that the food is not spicy at all, with nothing but the words for not, spicy and at all.",
  },
  {
    id: "core-wait-here-okay",
    meaning: "Wait here, okay?",
    sentence: "statement",
    situation: "You are out with a friend and want to run into a shop for a minute.",
    intent:
      "Ask your friend to wait here, with nothing but the words for wait and here (this exact spot) and the friendly ending for okay. Keep that ending, because without it the line sounds like an order.",
  },
  {
    id: "core-not-spicy-okay",
    meaning: "Not spicy, okay?",
    sentence: "statement",
    situation: "You order a papaya salad at a stall and remind the cook before she starts.",
    intent:
      "Ask for the dish without the heat, with nothing but the words for not and spicy and the friendly ending for okay. Keep that ending, because the line is there for it.",
  },
  {
    id: "core-help-me-with-this",
    meaning: "Help me with this, please",
    sentence: "statement",
    situation:
      "You want to move a heavy table in your room. A friend of your age sits on your sofa.",
    intent:
      'Ask for a hand, with nothing but the word for help and the softening word for a little, please. Keep the softening word. It is a small everyday favour, so do not use the shout for help that our line "Please help me!" has.',
  },
  {
    id: "core-slower-please",
    meaning: "Slower, please",
    sentence: "statement",
    situation: "A friend reads out a phone number, and you cannot type that fast.",
    intent:
      "Ask your friend to go slower, with nothing but the word for slow, said twice if that is more natural, and the softening word for a little, please. No word for speak or drive.",
  },
  {
    id: "core-wait-a-little",
    meaning: "Wait a little, please",
    sentence: "statement",
    situation:
      "Your friends are at the door and ready to leave. You are still looking for your keys.",
    intent:
      "Ask them to wait a little, with nothing but the word for wait, the softening word for a little, please, and the short friendly ending. Without the last two the line sounds like an order. No word for a moment.",
  },
  {
    id: "core-may-i-have-water",
    meaning: "May I have some water, please?",
    sentence: "statement",
    situation: "You have ordered your food at a small restaurant and want water with it.",
    intent:
      "Ask for water, with nothing but the words for may I have and water and the softening word for a little, please. No word for bottle or glass.",
  },
  {
    id: "core-may-i-have-this-one",
    meaning: "May I have this one, please?",
    sentence: "statement",
    situation: "You stand at the glass counter of a bakery and point at a cake.",
    intent:
      'Ask for the one you point at, with nothing but the words for may I have and this one. Use the word for may I have, and not the one for take, want (a thing), which our line "I\'ll have this one." has.',
  },
  {
    id: "core-that-one",
    meaning: "that one",
    sentence: "statement",
    situation:
      "The seller at a cake stall asks which one you want. You point at one at the back, out of your reach.",
    intent:
      "A few words that go together, and no whole sentence: the counting word for things and the word for that, as in the line for 'this one'. No word for take or want.",
    isPiece: true,
  },
  {
    id: "core-that-shop",
    meaning: "that shop",
    sentence: "statement",
    situation: "A friend asks where you bought your shirt. You point at a shop across the street.",
    intent:
      "A few words that go together, and no whole sentence: the word for shop and the word for that. No word for over there.",
    isPiece: true,
  },
  {
    id: "core-how-much-that-one",
    meaning: "How much is that one?",
    sentence: "question",
    situation:
      "At a market stall you point at a bag that hangs behind the seller. You ask for its price.",
    intent:
      "Ask the price of the one over there, with nothing but the counting word for things, the word for that and the word for how much. It is the same line as 'How much is this?' with that in place of this.",
  },
  {
    id: "core-do-it-like-this",
    meaning: "Do it like this",
    sentence: "statement",
    situation:
      "A Thai friend wants to make coffee the way you make it, and asks how. You show it with your hands.",
    intent:
      "Tell a friend to do it the way you show, with nothing but the words for do and like this. Add a softening word at the end only if it would sound like an order without it.",
  },
  {
    id: "core-not-like-this",
    meaning: "Not like this",
    sentence: "statement",
    situation:
      "You want a haircut, and the barber points at a photo in his book. It is not the cut that you mean.",
    intent:
      "Say that this is not the way you mean, with nothing but the words for 'it is not' and like this. Take the 'not' that says something is not the right one, and not the short 'not' alone.",
  },
  {
    id: "core-these-two",
    meaning: "these two",
    sentence: "statement",
    situation:
      "At a market stall you put two small things next to each other and show the seller which ones you mean.",
    intent:
      "A few words that go together, and no whole sentence: the number two, the counting word for things and the word for this. No word for take or want.",
    isPiece: true,
  },
  {
    id: "core-a-thai-person",
    meaning: "a Thai person",
    sentence: "statement",
    situation: "A friend asks who your new neighbour is. You say what you know about them.",
    intent:
      "A few words that go together, and no whole sentence: the word for person and the word for Thai. No number, no word for be and no word for country.",
    isPiece: true,
  },
  {
    id: "core-every-month",
    meaning: "every month",
    sentence: "statement",
    situation: "The owner of your room asks how often you want to pay the rent.",
    intent:
      "A few words that go together, and no whole sentence: the word for every and the word for month. It is the same as 'every day' with month in place of day.",
    isPiece: true,
  },
  {
    id: "core-how-much-altogether",
    meaning: "How much is it altogether?",
    sentence: "question",
    situation:
      "You have put some fruit, a drink and a snack on the counter of a small shop. You ask for the whole price.",
    intent:
      "Ask for the price of everything together, with nothing but the words for altogether and how much. No word for this, and no word for bill.",
  },
  {
    id: "core-pay-for-all",
    meaning: "I'll pay for all of it",
    sentence: "statement",
    situation:
      "You and two friends stand at the counter of a café. The cashier asks whether each of you pays for their own.",
    intent:
      "Say that the speaker is the one who pays for everything, with nothing but the words for I, pay and all of it. The word for I stays, because the question is who pays. No word for together, because that is another line, and no word for will.",
  },
  {
    id: "core-take-all",
    meaning: "I'll take all of it",
    sentence: "statement",
    situation:
      "A fruit seller has four mangoes left and asks how many you want. You want every one of them.",
    intent:
      "Say that the speaker takes everything that is there, with nothing but the words for take and all of it. No number, and no word for I or will.",
  },
  {
    id: "core-i-like-it",
    meaning: "I like it",
    sentence: "statement",
    situation: "A friend does not like a song that plays in the café. You say that you do.",
    intent:
      "Say that the speaker likes it, with nothing but the words for I and like. The word for I stays, because the line is there to teach it and the speaker sets their own taste against a friend's. No word for it.",
  },
  {
    id: "core-my-friend",
    meaning: "my friend",
    sentence: "statement",
    situation: "Somebody waves at you in the street, and the person next to you asks who that is.",
    intent:
      "A few words that go together, and no whole sentence: the word for friend and the word for I, which says whose friend it is. No longer word for 'belongs to', and no word for this or be.",
    isPiece: true,
  },
  {
    id: "core-are-you-free",
    meaning: "Are you free?",
    sentence: "question",
    situation:
      "You want to ask somebody at work, who is a little older than you, for a quick favour. First you ask whether they have time.",
    intent:
      "Ask whether the other person is free, with nothing but the word for you to somebody a little older, the word for free and the question word for yes or no. The word for you stays, because the line is there to teach it. No word for now or today.",
  },
  {
    id: "core-do-you-live-here",
    meaning: "Oh, do you live here?",
    sentence: "question",
    situation:
      "You meet the same person, a little older than you, in the lift of your building again. You start to talk.",
    intent:
      "Ask whether the other person lives in this building: the word for you to somebody a little older, the word for live or be at, the word for here (this place), and the question word. The word for you stays, because the line is there to teach it. Take the question word that checks a guess, as in 'oh, do you?', if the plain one for yes or no would sound like asking whether somebody is in.",
  },
  {
    id: "core-whats-this-shops-name",
    meaning: "What's this shop's name?",
    sentence: "question",
    situation:
      "You sit in a café that you like and want to tell a friend where you are. You ask the staff.",
    intent:
      "Ask for the name of the shop that you are in, with nothing but the words for shop, this, name and what. No word for called.",
  },
  {
    id: "core-are-you-thai",
    meaning: "Are you Thai?",
    sentence: "question",
    situation:
      "At a party you start to talk with somebody, and you do not know whether you can speak Thai with them.",
    intent:
      "Ask whether the other person is Thai, with nothing but the words for be, person and Thai and the question ending that means or not, in its short everyday form. That ending is the usual one after be and a noun. The word for be stays, because the line is there to teach it. No word for you.",
  },
  {
    id: "core-were-friends",
    meaning: "We're friends",
    sentence: "statement",
    situation:
      "You check in at a small hotel with a friend. The staff ask whether you two are a couple.",
    intent:
      "Say that the two of you are friends, with nothing but the words for be, friend and each other. No word for we, and no word for only.",
  },
  {
    id: "core-thai-food",
    meaning: "Thai food",
    sentence: "statement",
    situation: "A friend asks what you would like for dinner tonight.",
    intent:
      "A few words that go together, and no whole sentence: the word for food and the word for Thai. No word for eat or want.",
    isPiece: true,
  },
  {
    id: "core-a-thai-friend",
    meaning: "a Thai friend",
    sentence: "statement",
    situation: "Somebody asks who taught you a Thai word that you used.",
    intent:
      "A few words that go together, and no whole sentence: the word for friend and then the words for a Thai person. No word for my, and no number.",
    isPiece: true,
  },
  {
    id: "core-meet-a-friend",
    meaning: "I'm going to meet a friend",
    sentence: "statement",
    situation: "A neighbour in the lift asks what you are doing this evening.",
    intent:
      "Say that the speaker goes to meet a friend, with nothing but the words for go, meet and friend. Keep the word for go, because without it the line is heard as running into a friend by chance. Use the everyday word for meet, the one in 'See you tomorrow'. No word for I, will or the time.",
  },
  {
    id: "core-my-partner-is-thai",
    meaning: "My partner is Thai",
    sentence: "statement",
    situation: "A taxi driver asks how you learned to speak Thai.",
    intent:
      "Say that the speaker's partner is Thai, with nothing but the words for partner, be, person and Thai. Use the everyday word for partner that fits a man and a woman. No word for my.",
  },
  {
    id: "core-did-you-come-alone",
    meaning: "Oh, did you come alone?",
    sentence: "question",
    situation:
      "At a cooking class you start to talk with another guest. Nobody seems to be with them.",
    intent:
      "Ask whether the other person came on their own, with nothing but the words for come and alone and the question word. Take the question word that checks what somebody can see, as in 'oh, did you?'. No word for you.",
  },
  {
    id: "core-eat-alone",
    meaning: "I'm eating alone",
    sentence: "statement",
    situation:
      "A friend calls at noon and hears that you are at a noisy food stall. They ask who you are eating with.",
    intent:
      "Say that the speaker eats on their own, with nothing but the words for eat and alone. Leave out the word for rice, because the friend knows that you are eating. No word for I.",
  },
  {
    id: "core-can-i-go",
    meaning: "Can I go?",
    sentence: "question",
    situation:
      "It has rained all night, and you want to visit a waterfall. You ask the staff of your guesthouse whether that is possible today.",
    intent:
      "Ask whether it is possible to go, with nothing but the word for go, the word for can and the question word for yes or no. No word for I, for the place or for today.",
  },
  {
    id: "core-cant-eat-it",
    meaning: "I can't eat it",
    sentence: "statement",
    situation:
      "You try the papaya salad that a friend ordered. It is much too spicy for you, and your friend offers you more.",
    intent:
      "Say that the speaker cannot eat it, with nothing but the words for eat, not and can. Nothing about the reason, and no word for it or for spicy.",
  },
  {
    id: "core-want-to-eat-it",
    meaning: "I want to eat it",
    sentence: "statement",
    situation:
      "A friend shows you a photo of a mango dessert from a shop near your home. It looks very good.",
    intent:
      "Say that the speaker wants to eat what is in the photo, with nothing but the words for want to and eat. It is about one dish that both can see and not about a meal, so the word for rice stays out. No word for it.",
  },
  {
    id: "core-dont-want-to-go",
    meaning: "I don't want to go",
    sentence: "statement",
    situation:
      "Your friends are going to a loud bar tonight. You would like to stay at home, and you tell a close friend.",
    intent:
      "Say that the speaker does not want to go, with nothing but the words for not, want to and go. No word for I or for the place.",
  },
  {
    id: "core-have-to-work",
    meaning: "I have to work",
    sentence: "statement",
    situation: "A friend asks you to come to the sea tomorrow. You have a working day.",
    intent:
      "Say that the speaker has to work, with nothing but the words for have to and work. No word for I, for tomorrow or for because.",
  },
  {
    id: "core-dont-have-to-pay",
    meaning: "You don't have to pay",
    sentence: "statement",
    situation: "You have paid for the coffee already. Your friend takes out some money.",
    intent:
      "Tell a friend that they need not pay, with nothing but the words for not, have to and pay. It is kind, and it forbids nothing. No word for you or for already.",
  },
  {
    id: "core-ill-go-tomorrow",
    meaning: "I'll go tomorrow",
    sentence: "statement",
    situation:
      "A Thai friend asks whether you have seen the big temple in the town yet. Your plan is to see it the next day.",
    intent:
      "Say that the speaker goes there tomorrow, with nothing but the words for tomorrow, will and go. The word for will stays, because the line is there to teach it. No word for already, because with it the line says that the speaker is leaving.",
  },
  {
    id: "core-will-you-go",
    meaning: "Will you go?",
    sentence: "question",
    situation: "There is a temple fair on Saturday. You ask a friend about their plan.",
    intent:
      "Ask whether a friend is going, with nothing but the words for will and go and the question word for yes or no. The word for will stays, because the line is there to teach it. No word for you or together.",
  },
  {
    id: "core-what-will-you-eat",
    meaning: "What will you eat?",
    sentence: "question",
    situation:
      "You and a friend look at the signs of a food court. You ask what your friend is going to have.",
    intent:
      "Ask what a friend is going to eat, with nothing but the words for will, eat and what. The word for will stays, because the line is there to teach it. No word for you or rice.",
  },
  {
    id: "core-is-there-a-restroom",
    meaning: "Is there a restroom?",
    sentence: "question",
    situation:
      "You buy a drink at a small café by the road. You ask the staff whether they have a restroom.",
    intent:
      "Ask whether there is a restroom, with nothing but the words for have and restroom and the question word for yes or no. Do not ask where it is, because that is another line.",
  },
  {
    id: "core-give-it-to-a-friend",
    meaning: "I'm giving it to a friend",
    sentence: "statement",
    situation: "You buy a small bag at a market. The seller asks whether it is for you.",
    intent:
      "Say that the thing is for a friend, with nothing but the words for give and friend. No word for buy, present, I or it.",
  },
  {
    id: "core-do-it-for-me",
    meaning: "Please do it for me",
    sentence: "statement",
    situation:
      "You fold little parcels from banana leaves with a friend, and yours falls open again. You hold it out to your friend.",
    intent:
      "Ask somebody to do it in your place: the word for help, which makes it a request, the word for do, the word for give, which here means 'for me', and the softening word for please. It is built like 'Please peel it for me'.",
  },
  {
    id: "core-open-it-for-me",
    meaning: "Please open it for me",
    sentence: "statement",
    situation:
      "You cannot open a bottle of water after your training. You hold it out to a friend.",
    intent:
      "Ask somebody to open it for you: the word for open, the word for give, which here means 'for me', and the softening word for please. It is built like 'Please peel it for me'. No word for bottle or help.",
  },
  {
    id: "core-can-i-use-this",
    meaning: "Can I use this?",
    sentence: "question",
    situation:
      "At the gym you point at a skipping rope that hangs on the wall. You ask the trainer.",
    intent:
      "Ask whether the speaker may use the thing in sight, with nothing but the word for use, the counting word for things, the word for this, the word for can and the question word for yes or no. No word for borrow.",
  },
  {
    id: "core-put-in-an-egg",
    meaning: "Put in an egg, please",
    sentence: "statement",
    situation: "You order noodle soup at a stall. The cook asks what you want in it.",
    intent:
      "Tell the cook to put an egg in, with nothing but the words for put in and egg. It is as short as the line 'No chili, please'. Use the plain word for egg, not a fried egg, and not the word for add.",
  },
  {
    id: "core-put-in-ice",
    meaning: "Put in some ice, please",
    sentence: "statement",
    situation:
      "You buy a soft drink at a market. The seller opens the bottle and takes an empty cup.",
    intent:
      "Tell the seller to put ice in, with nothing but the words for put in and ice. It is as short as the line 'No chili, please'. Do not use 'may I have', because that is another line.",
  },
  {
    id: "core-try-this-one",
    meaning: "Try this one",
    sentence: "statement",
    situation:
      "You eat with a friend and like one of the snacks best. You push it over to your friend.",
    intent:
      "Invite a friend to try the one you point at: the word for try, the counting word for things and the word for this. Keep one short softening word at the end, so that it is an invitation and no order. No word for want or eat.",
  },
  {
    id: "core-im-coming-tomorrow",
    meaning: "I'm coming tomorrow",
    sentence: "statement",
    situation: "After a class at the gym the trainer asks when you train again.",
    intent:
      "Say that the speaker comes here tomorrow, with nothing but the words for tomorrow and come. Use come and not go, because the speaker stands in the place they come back to. No word for I, will or again.",
  },
  {
    id: "core-came-with-a-friend",
    meaning: "I came with a friend",
    sentence: "statement",
    situation:
      "You arrive at a party in a house where you know nobody. The host asks whether you are alone.",
    intent:
      "Say that the speaker came with a friend, with nothing but the words for come, with and friend. It is the same line as 'I came with my partner', with friend in place of partner.",
  },
  {
    id: "core-going-back-home",
    meaning: "I'm going back home",
    sentence: "statement",
    situation: "It is late, and you leave a bar. A friend at the door asks where you are off to.",
    intent:
      "Say that the speaker goes home, with nothing but the words for go back and home. No word for I, first or already.",
  },
  {
    id: "core-going-back-to-room",
    meaning: "I'm going back to the room",
    sentence: "statement",
    situation:
      "You meet another guest of your small hotel on the street in the evening. They ask where you are going.",
    intent:
      "Say that the speaker goes back to the hotel room, with nothing but the words for go back and room. Use the short word for room alone. No word for I, hotel or sleep.",
  },
  {
    id: "core-sit-here",
    meaning: "I'll sit here",
    sentence: "statement",
    situation:
      "The staff of a café ask where you want to sit. You put your hand on a chair by the window.",
    intent:
      "Say that the speaker takes this seat, with nothing but the words for sit and here (this exact spot). Use the same word for here as in 'Can I sit here?'. No word for I or will.",
  },
  {
    id: "core-sit-and-wait",
    meaning: "Can I sit and wait here?",
    sentence: "question",
    situation:
      "You want a haircut, and two people are before you. You see a free chair at the wall.",
    intent:
      "Ask whether you can sit here and wait, with nothing but the words for sit, wait, here (this exact spot) and the question for can. No word for I or and.",
  },
  {
    id: "core-walking-home",
    meaning: "I'm walking home",
    sentence: "statement",
    situation:
      "You leave a friend's place in the evening. Your friend wants to call a taxi, but you live near.",
    intent:
      "Say that the speaker goes home on foot, with nothing but the words for walk, go back and home. No word for I, and nothing about the taxi.",
  },
  {
    id: "core-walk-slowly",
    meaning: "Walk slowly, please",
    sentence: "statement",
    situation: "You walk through a busy market with a friend who is much faster than you.",
    intent:
      "Ask a friend to walk slowly: the word for walk, the word for slow said twice, as Thai people say it, and the softening word for please, so that it is no order. No word for wait.",
  },
  {
    id: "core-wait-here",
    meaning: "I'll wait here",
    sentence: "statement",
    situation:
      "Your friend runs back to the room for a phone. You stay at the front door and say where you will be.",
    intent:
      "Say that you yourself will wait at this spot, with nothing but the words for I, wait and here (this exact spot) and the short friendly ending. The word for I stays, because without it the friend hears an order to wait.",
  },
  {
    id: "core-waiting-for-friend",
    meaning: "I'm waiting for a friend",
    sentence: "statement",
    situation: "You sit alone at a table for two, and the waiter asks if you want to order.",
    intent:
      "Say that you are waiting for a friend, with nothing but the verb for wait and the word for friend. The word for right now may follow only if the line sounds cut off without it.",
  },
  {
    id: "core-stop-and-rest",
    meaning: "Shall we stop and rest?",
    sentence: "question",
    situation:
      "You walk around the old town with a friend in the midday heat. You see a bench in the shade.",
    intent:
      "Ask a friend whether you both stop and take a rest, with nothing but the verb for stop (doing something), the verb for rest, the word for together and the question word for yes or no. As a question it is a suggestion and not an order.",
  },
  {
    id: "core-shop-off-today",
    meaning: "The shop is taking today off",
    sentence: "statement",
    situation:
      "You and a friend come to your usual noodle shop and the shutter is down. You tell your friend why.",
    intent:
      "Say that the shop has its day off today, with nothing but the words for today, shop and stop (the verb that also means to have a day off). Do not use the word for close.",
  },
  {
    id: "core-turn-on-air-con",
    meaning: "Turn on the air con, please",
    sentence: "statement",
    situation: "You get into a hot taxi at noon and ask the driver.",
    intent:
      "Ask somebody to turn on the air conditioner, with nothing but the verb for open or turn on, the short everyday word for air conditioner, and the softening word for please. Without the softener it sounds like an order.",
  },
  {
    id: "core-open-yet",
    meaning: "Are you open yet?",
    sentence: "question",
    situation:
      "You come to a café early in the morning. The door is half open and somebody is still putting out the chairs.",
    intent:
      "Ask whether they are open yet, with nothing but the verb for open and the words for or not yet. Do not name the shop.",
  },
  {
    id: "core-is-shop-open",
    meaning: "Is the shop open?",
    sentence: "question",
    situation:
      "You want to buy water and ask a neighbour whether the little shop on the corner is open.",
    intent:
      "Ask whether the shop is open, with nothing but the word for shop, the verb for open and the yes-or-no question word.",
  },
  {
    id: "core-turn-off-air-con",
    meaning: "Turn off the air con, please",
    sentence: "statement",
    situation: "You are cold in a friend's car and ask your friend, who drives.",
    intent:
      "Ask somebody to turn off the air conditioner, with nothing but the verb for close or turn off, the short everyday word for air conditioner, and the softening word for please. Without the softener it sounds like an order.",
  },
  {
    id: "core-already-closed",
    meaning: "It's already closed",
    sentence: "statement",
    situation:
      "Late in the evening a friend wants to go to the café downstairs. You have just walked past it, and it was dark.",
    intent:
      "Say that it is closed already, with nothing but the verb for close and the word for already. Do not name the shop.",
  },
  {
    id: "core-can-i-eat-this",
    meaning: "Can I eat this?",
    sentence: "question",
    situation:
      "There is a plate of snacks on the table at a friend's home. You point at one and ask if you may have it.",
    intent:
      "Ask whether you can eat this one, with nothing but the words for this one, eat, can and the yes-or-no question word. It asks if you may have it, and says nothing about whether the food is good for you.",
  },
  {
    id: "core-want-to-drink-water",
    meaning: "I want to drink water",
    sentence: "statement",
    situation:
      "You are on a walk in the heat with a guide who is older than you and whom you met this morning. The guide asks what you need.",
    intent:
      "Say that you want to drink water, with nothing but the words for want to, drink and water. Use the verb that means only drink, not the one for eat that people also use for drinks.",
  },
  {
    id: "core-drink-coffee",
    meaning: "Would you like some coffee?",
    sentence: "question",
    situation:
      "A neighbour who is older than you visits you at home for the first time. You offer them something to drink.",
    intent:
      "Offer coffee in a polite way, with nothing but the verb for drink, the word for coffee and the question word for yes or no. Use the verb that means only drink, because you speak to an older guest. No word for you or want.",
  },
  {
    id: "core-want-to-sleep",
    meaning: "I want to sleep",
    sentence: "statement",
    situation:
      "You have just arrived after a night on the bus. A friend asks what you want to do first.",
    intent:
      "Say that you want to sleep, with nothing but the words for want to and sleep. Do not use the word for sleepy.",
  },
  {
    id: "core-want-to-rest",
    meaning: "I want to rest now",
    sentence: "statement",
    situation:
      "You have been out with friends since the morning, and they ask if you are coming to one more place.",
    intent:
      "Say that it is time for a rest for you, with nothing but the words for want to, rest and already. Use the short everyday verb for rest that also means to stay the night.",
  },
  {
    id: "core-stay-two-nights",
    meaning: "I'm staying two nights",
    sentence: "statement",
    situation: "The woman at the desk of a small guesthouse asks how long you are staying.",
    intent:
      "Say that you are staying two nights, with nothing but the verb for stay the night (the same as rest), the number two and the counting word for nights.",
  },
  {
    id: "core-going-to-work",
    meaning: "I'm going to work",
    sentence: "statement",
    situation: "A neighbour sees you leave in the morning and asks where you are going.",
    intent: "Say that you are going to work, with nothing but the verbs for go and work.",
  },
  {
    id: "core-work-here",
    meaning: "I work here",
    sentence: "statement",
    situation: "A visitor at the dive shop where you work asks if you are a guest too.",
    intent:
      "Say that you work at this place, with nothing but the verb for work and the word for here (this place), not the one for this exact spot.",
  },
  {
    id: "core-not-working-today",
    meaning: "I'm not working today",
    sentence: "statement",
    situation: "A friend writes in the morning and asks if you have time. It is your day off.",
    intent:
      "Say that you are not working today, with nothing but the words for today, not, the small word that turns not into a plain fact (did or get to) and work. Without that small word the line sounds like a refusal to work. Do not use the word for stop or day off.",
  },
  {
    id: "core-do-laundry-here",
    meaning: "I do my laundry here",
    sentence: "statement",
    situation:
      "You walk past the coin laundry on your street with a friend, who asks where you wash your clothes.",
    intent:
      'Say that you wash your clothes at this place, with nothing but the everyday words for do laundry and the word for here (this place). It is not about leaving the clothes with somebody. Write it as the two words "wash" and "laundry", each with its own word meaning, as our older line about washing clothes does.',
  },
  {
    id: "core-how-much-laundry",
    meaning: "How much is it to do laundry?",
    sentence: "question",
    situation: "You come to a laundry shop for the first time, with a bag of clothes.",
    intent:
      'Ask what it costs to have clothes washed, with nothing but the everyday words for do laundry and how much. No word for a kilo or a piece. Write it as the two words "wash" and "laundry", each with its own word meaning, as our older line about washing clothes does.',
  },
  {
    id: "core-doing-laundry-today",
    meaning: "I'm doing laundry today",
    sentence: "statement",
    situation: "A friend asks what your plans are. You have no clean shirts left.",
    intent:
      'Say that you are doing laundry today, with nothing but the word for today and the everyday words for do laundry. Write it as the two words "wash" and "laundry", each with its own word meaning, as our older line about washing clothes does.',
  },
  {
    id: "core-cant-speak-it",
    meaning: "I can't speak it",
    sentence: "statement",
    situation: "Somebody at the next table asks if you speak Chinese. You don't.",
    intent:
      "Say that you cannot speak it, with nothing but the words for speak, not and can. Do not name the language.",
  },
  {
    id: "core-call-a-car",
    meaning: "I'll call a car",
    sentence: "statement",
    situation:
      "Dinner is over and it is too far to walk home. You take out your phone and tell your friends.",
    intent:
      "Say that you are getting a car to come. Start with the short word for in a moment, which shows that you do it yourself, then the verb for call (somebody over), the everyday word for car and the short friendly ending. Do not say taxi, and do not use the verb for phoning.",
  },
  {
    id: "core-call-friend-over",
    meaning: "I'll call a friend over",
    sentence: "statement",
    situation:
      "You sit at a big table at the night market and see a friend walk past. You tell the others.",
    intent:
      "Say that you will call a friend over to the table now. Start with the short word for in a moment, which shows that you do it yourself, then the verb for call (somebody over), the word for friend and the verb for come, and the short friendly ending. Do not use the verb for phoning.",
  },
  {
    id: "core-do-you-know",
    meaning: "Do you know?",
    sentence: "question",
    situation:
      "You and a friend stand at the pier, and neither of you is sure when the boat leaves. You turn to another friend.",
    intent:
      "Ask a friend whether he or she knows it, with nothing but the verb for know (a fact) and the yes-or-no question word. Do not use the verb for knowing a person or a place.",
  },
  {
    id: "core-cant-remember",
    meaning: "I can't remember",
    sentence: "statement",
    situation:
      "A friend asks for the name of the café where you ate last week. It is gone from your head.",
    intent:
      "Say that you cannot remember, with nothing but the words for remember, not and can. Do not use the word for forget.",
  },
  {
    id: "core-do-you-remember",
    meaning: "Do you remember?",
    sentence: "question",
    situation: "You show a friend a photo of a place where you two ate last year.",
    intent:
      "Ask a friend whether he or she remembers, with nothing but the words for remember and can and the yes-or-no question word.",
  },
  {
    id: "core-remember-now",
    meaning: "I remember now",
    sentence: "statement",
    situation:
      "Somebody at a party says that you met last year. You look at them again, and then you know who they are.",
    intent:
      "Say that you remember it now, with nothing but the words for remember, can and already.",
  },
  {
    id: "core-learning-muay-thai",
    meaning: "I'm learning Muay Thai",
    sentence: "statement",
    situation: "A neighbour sees your boxing gloves and asks what you do with them.",
    intent:
      "Say that you are learning Muay Thai, with nothing but the verb for learn and the full name of the sport. Do not use the verb for boxing or punching.",
  },
  {
    id: "core-want-to-learn",
    meaning: "I want to learn",
    sentence: "statement",
    situation:
      "A friend tells you about a cooking course in your street and asks if you would like to go to the lessons.",
    intent:
      "Say that you want to learn, with nothing but the words for want to and learn. Do not name what you want to learn.",
  },
  {
    id: "core-cant-read-thai",
    meaning: "I can't read Thai",
    sentence: "statement",
    situation: "The waiter hands you a menu that is only in Thai.",
    intent:
      "Say that you cannot read Thai, with nothing but the verb for read, the word for Thai, and not with can, the way Thai people say that somebody cannot read a script.",
  },
  {
    id: "core-reading-a-book",
    meaning: "I'm reading a book",
    sentence: "statement",
    situation: "A friend writes and asks what you are doing. You are on your balcony with a novel.",
    intent:
      "Say that you are reading a book right now, with nothing but the word for reading a book and the word for right now.",
  },
  {
    id: "core-read-this-for-me",
    meaning: "Read this for me, please",
    sentence: "statement",
    situation: "You found a note in Thai on your door and show it to a neighbour.",
    intent:
      "Ask somebody to read this one for you, with nothing but the words for read, this one, for me and the softening word for please. Without the softener it sounds like an order.",
  },
  {
    id: "core-like-this-one",
    meaning: "I like this one",
    sentence: "statement",
    situation: "You look at phone cases at the market with a friend and point at one of them.",
    intent:
      "Say that you like this one, with nothing but the words for like and this one. Do not name the thing.",
  },
  {
    id: "core-dont-like-it",
    meaning: "I don't like it",
    sentence: "statement",
    situation: "A friend asks how you find the song that is playing. It is not for you.",
    intent:
      "Say that you don't like it, with nothing but the words for not and like. Do not name the thing.",
  },
  {
    id: "core-can-you-help",
    meaning: "Can you help?",
    sentence: "question",
    situation:
      "Your suitcase is too heavy for the stairs, and you ask the man at the guesthouse desk.",
    intent:
      "Ask somebody whether he or she can help you, with nothing but the verb for help, the softening word for a little, can and the yes-or-no question word. It asks for help, it does not offer it.",
  },
  {
    id: "core-help-me-look-at-this",
    meaning: "Could you look at this for me, please?",
    sentence: "statement",
    situation:
      "You are stuck in the booking app for the train and hold out your phone to a Thai friend.",
    intent:
      "Ask somebody to help and take a look at this one for you, with nothing but the words for help, look, this one, for me and the softening word for please. Without the softener it sounds like an order.",
  },
  {
    id: "core-want-to-go-on-trip",
    meaning: "I want to go on a trip",
    sentence: "statement",
    situation: "You have a few free days coming up and tell a friend what you feel like doing.",
    intent:
      "Say that you want to go on a trip, with nothing but the words for want to and the everyday words for go out or go on a trip. Do not name a place.",
  },
  {
    id: "core-where-did-you-go-trip",
    meaning: "Where did you go on your trip?",
    sentence: "question",
    situation: "A friend is back after a week away, with a tan and a bag of snacks for you.",
    intent:
      "Ask a friend who is back where the trip went, with nothing but the everyday words for go on a trip, the short word for where that follows go, and the word for come at the end, which shows that the trip is over.",
  },
  {
    id: "core-learning-thai-is-fun",
    meaning: "Learning Thai is fun",
    sentence: "statement",
    situation: "Somebody at the café sees your notebook and asks how the lessons are going.",
    intent:
      "Say that learning Thai is fun, with nothing but the verb for learn, the words for the Thai language and the word for fun. One short word after fun that makes it sound friendly is fine.",
  },
  {
    id: "core-going-to-sea-tomorrow",
    meaning: "I'm going to the sea tomorrow",
    sentence: "statement",
    situation: "A friend asks about your plans for the weekend. Your bag is packed.",
    intent:
      "Say that you are going to the sea tomorrow, with nothing but the words for tomorrow, go and sea.",
  },
  {
    id: "core-near-the-sea",
    meaning: "It's near the sea",
    sentence: "statement",
    situation: "A friend asks where your guesthouse is.",
    intent:
      "Say that the place is near the sea, with nothing but the words for near and sea. Do not name the place, and do not use the word for the edge of the sea.",
  },
  {
    id: "core-dont-put-in-chicken",
    meaning: "Don't put any chicken in, please",
    sentence: "statement",
    situation:
      "You order noodles at a stall, and the cook reaches for the chicken. You feel like having it with vegetables only today.",
    intent:
      "Tell the cook not to put in chicken, with nothing but the words for not, put in and chicken. It is a wish about taste. Use the short form that people say when they order.",
  },
  {
    id: "core-put-in-pork",
    meaning: "Put some pork in, please",
    sentence: "statement",
    situation: "You order fried noodles at a stall, and the cook asks what you want in them.",
    intent:
      "Tell the cook to put in pork, with nothing but the words for put in and pork. Use the short form that people say when they order.",
  },
  {
    id: "core-eat-fish",
    meaning: "I eat fish",
    sentence: "statement",
    situation: "A Thai friend plans a dinner at home and asks what you eat.",
    intent:
      "Say that you eat fish, with nothing but the verb for eat and the word for fish. It tells what you eat, not what you like.",
  },
  {
    id: "core-deep-fried-fish",
    meaning: "Deep-fried fish",
    sentence: "statement",
    situation:
      "You point at the golden fish in the tray of a street stall and tell a friend what it is.",
    intent:
      "Name the food: the word for fish and then the word for deep-fried. These are two words that go together and no whole sentence. Do not use the words for grilled or stir-fried.",
    isPiece: true,
  },
  {
    id: "core-how-much-is-this-fish",
    meaning: "How much is this fish?",
    sentence: "question",
    situation: "You stand at a fish stall at the morning market and point at one fish on the ice.",
    intent:
      "Ask the price of this one fish, with nothing but the word for fish, the counting word for animals, the word for this and the words for how much.",
  },
  {
    id: "core-egg-fried-rice",
    meaning: "Egg fried rice",
    sentence: "statement",
    situation: "You read the board of a food stall with a friend and say what you will have.",
    intent:
      "Name the dish: fried rice and then the plain word for egg. These are words that go together and no whole sentence. Do not say fried egg or omelette, because the egg is stirred into the rice.",
    isPiece: true,
  },
  {
    id: "core-stir-fried-vegetables",
    meaning: "Stir-fried vegetables",
    sentence: "statement",
    situation: "You share a few dishes with friends and name one more for the table.",
    intent:
      "Name the dish: the word for stir-fried and then the plain word for vegetables. These are two words that go together and no whole sentence. Do not name one kind of vegetable.",
    isPiece: true,
  },
  {
    id: "core-put-in-vegetables",
    meaning: "Put some vegetables in, please",
    sentence: "statement",
    situation: "You order noodle soup at a stall, and the cook asks what you want in it.",
    intent:
      "Tell the cook to put in vegetables, with nothing but the words for put in and vegetables. Use the short form that people say when they order.",
  },
  {
    id: "core-no-vegetables",
    meaning: "No vegetables, please",
    sentence: "statement",
    situation:
      "You order noodles at a street stall. You don't like vegetables, so you ask the cook to leave them out.",
    intent:
      'Ask the cook to leave out vegetables, with nothing but the words for not, put in and vegetables, built like our line "No coriander, please".',
  },
  {
    id: "core-grilled-beef",
    meaning: "grilled beef",
    sentence: "statement",
    situation:
      "You stand at a grill stall with a friend, who asks what you would like. You name it.",
    intent:
      "Name beef cooked on the grill, with nothing but the words for beef and grilled. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-grilled-or-deep-fried",
    meaning: "Grilled or deep-fried?",
    sentence: "question",
    situation:
      "A friend asks you to bring some chicken from the market. The stall has two kinds, so you ask which one your friend wants.",
    intent:
      "Ask which of the two ways of cooking somebody wants, with nothing but the words for grilled, or and deep-fried. Leave out the word for chicken and the word for want.",
  },
  {
    id: "core-deep-fried-chicken",
    meaning: "deep-fried chicken",
    sentence: "statement",
    situation:
      "You are at a street stall in the evening. The seller asks what you would like, and you name it.",
    intent:
      "Name chicken that is deep-fried, with nothing but the words for chicken and deep-fried. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-deep-fried-pork",
    meaning: "deep-fried pork",
    sentence: "statement",
    situation:
      "A friend asks what you are having with your sticky rice this morning. You name what you bought at the stall.",
    intent:
      "Name pork that is deep-fried, with nothing but the words for pork and deep-fried. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-rice-soup",
    meaning: "rice soup",
    sentence: "statement",
    situation:
      "You have breakfast at a small shop near your home. The owner asks what you would like, and you name it.",
    intent:
      "Name the everyday Thai rice soup, with nothing but the words for rice and boiled. It is not the thick rice porridge called jok, and no meat is named. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-hot-water",
    meaning: "hot water",
    sentence: "statement",
    situation:
      "You bought instant noodles in a small shop. The staff ask what you still need, and you name it.",
    intent:
      "Name water that is hot, with nothing but the words for water and hot. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-iced-coffee",
    meaning: "iced coffee",
    sentence: "statement",
    situation: "A friend goes to get drinks and asks what you would like. You name it.",
    intent:
      'Name coffee served cold, with nothing but the words for coffee and iced. Leave out the glass and the number, because our line "One iced coffee, please" already has them. It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-hot-coffee",
    meaning: "hot coffee",
    sentence: "statement",
    situation:
      "It is early in the morning at a coffee stall. The seller asks what you would like, and you name it.",
    intent:
      "Name coffee served hot, with nothing but the words for coffee and hot. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-coffee-shop",
    meaning: "coffee shop",
    sentence: "statement",
    situation: "A friend asks on the phone what kind of place you are sitting in. You name it.",
    intent:
      "Name a shop that sells coffee, with nothing but the words for shop and coffee. Do not use the word borrowed from café. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-no-ice",
    meaning: "No ice, please",
    sentence: "statement",
    situation: "You order a drink at a stall and want it without ice.",
    intent:
      'Ask for a drink without ice, with nothing but the words for not, put in and ice, built like our line "No coriander, please".',
  },
  {
    id: "core-cold-water",
    meaning: "cold water",
    sentence: "statement",
    situation:
      "It is hot, and you stop at a small shop. The seller asks what you would like, and you name it.",
    intent:
      'Name drinking water that is cold, with nothing but the words for water and iced or cold, as two words, each with its own sound and its own word meaning, as in the line "hot water". Do not use the word for ice. It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-a-little-spicy",
    meaning: "A little spicy, please",
    sentence: "statement",
    situation:
      "You order a papaya salad. The cook asks how spicy you want it, and you want to feel the chili only a little.",
    intent:
      'Tell the cook that you want it a little spicy, with nothing but the words for spicy and a little. It must not say "less spicy" or "a bit too spicy", because other lines say those.',
  },
  {
    id: "core-not-sweet",
    meaning: "Not sweet, please",
    sentence: "statement",
    situation:
      "You order an iced tea at a drinks stall, and the seller asks how sweet you want it.",
    intent:
      'Ask for a drink that is not sweet, with nothing but the words for not and sweet, built like our line "Not spicy, please". Do not use the word for sugar.',
  },
  {
    id: "core-too-sweet",
    meaning: "It's too sweet",
    sentence: "statement",
    situation: "You taste the iced tea you just bought. A friend asks how it is.",
    intent:
      'Say that it is sweeter than you want, with nothing but the word for sweet and the short word for too, as in our line "It\'s too small". Leave out "a little". For "too", use the short everyday word that stands after the describing word.',
  },
  {
    id: "core-food-here-is-delicious",
    meaning: "The food here is delicious",
    sentence: "statement",
    situation:
      "You eat with a friend in a small restaurant that you know well, and you tell your friend why you come back.",
    intent:
      "Say that the food at this place is delicious, with nothing but the words for food, here and delicious.",
  },
  {
    id: "core-already-ordered",
    meaning: "I've already ordered",
    sentence: "statement",
    situation:
      "You sit in a restaurant. A second waiter comes and asks what you would like, but your order is already with the kitchen.",
    intent:
      "Say that the order is already made, with nothing but the words for order and already. Leave out the word for food.",
  },
  {
    id: "core-this-shop",
    meaning: "this shop",
    sentence: "statement",
    situation:
      "You walk down a street with a friend, who asks which shop you mean. You point at the one in front of you.",
    intent:
      "Point out the shop in front of you, with nothing but the words for shop and this. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-shop-is-closed",
    meaning: "The shop is closed",
    sentence: "statement",
    situation:
      "You went to get food, but the lights are off and the door is shut. You call a friend, who is waiting for you.",
    intent:
      "Say that the shop is closed at the moment, with the words for shop and closed. The word for already may follow if the line sounds cut off without it. Do not say that the shop has its day off, because another line says that.",
  },
  {
    id: "core-buying-water",
    meaning: "I'm buying water",
    sentence: "statement",
    situation:
      "You stop at a small shop on the way. A friend asks on the phone what you are buying.",
    intent: "Answer that you are buying water, with nothing but the words for buy and water.",
  },
  {
    id: "core-buy-this-one",
    meaning: "I'll buy this one",
    sentence: "statement",
    situation:
      "You compare two fans in a shop with a friend, who asks which one you are buying. You point at it.",
    intent:
      "Say that this is the one you are buying, with nothing but the words for buy, thing and this. Use the word for buy and not the word for take.",
  },
  {
    id: "core-where-did-you-buy-it",
    meaning: "Where did you buy it?",
    sentence: "question",
    situation: "A friend has a nice bag, and you would like one too.",
    intent:
      'Ask where your friend bought something that they already have, with the words for buy and where. It must not be heard as "Where can I buy it?", so a small word that shows it is already bought may stay if the line needs it.',
  },
  {
    id: "core-pay-here",
    meaning: "You pay here",
    sentence: "statement",
    situation:
      "You are at a food court with a friend, who is looking for the place to pay. You stand at the counter and point at it.",
    intent:
      "Tell somebody that this is the place to pay, with nothing but the words for pay and here (this exact spot). It is friendly information and no order. Leave out the word for money.",
  },
  {
    id: "core-pay-tomorrow",
    meaning: "I'll pay tomorrow",
    sentence: "statement",
    situation:
      "You pick up your laundry near your home, but you left your money in your room. The owner knows you well.",
    intent:
      "Say in a friendly way that you will come and pay tomorrow, with nothing but the words for tomorrow, come and pay and the short friendly ending. It must not sound like something you have decided without the owner. Leave out the word for will and the word for money.",
  },
  {
    id: "core-no-money",
    meaning: "I have no money",
    sentence: "statement",
    situation:
      "It is the end of the month. A friend wants to go to an expensive restaurant, and you say with a smile why you can't.",
    intent: "Say that you have no money, with nothing but the words for not, have and money.",
  },
  {
    id: "core-not-enough-money",
    meaning: "I don't have enough money",
    sentence: "statement",
    situation:
      "You are paying at a market stall. You count your cash, and it is less than the price.",
    intent:
      "Say that the money you have is not enough, with nothing but the words for money, not and enough. Leave out the word for have.",
  },
  {
    id: "core-money-all-gone",
    meaning: "My money is all gone",
    sentence: "statement",
    situation:
      "You come back from a day of shopping. A friend asks whether you want to go out again tonight.",
    intent:
      "Say that you have spent all your money, with nothing but the words for money, all gone and already.",
  },
  {
    id: "core-this-room-is-expensive",
    meaning: "This room is expensive",
    sentence: "statement",
    situation:
      "You look at rooms to rent with a friend. After the second room you say what you think of its price.",
    intent:
      "Say that the price of this room is high, with nothing but the words for room, this and expensive. Leave out the words for too and very.",
  },
  {
    id: "core-not-expensive",
    meaning: "It's not expensive",
    sentence: "statement",
    situation: "A friend likes your new shirt and asks whether it cost a lot.",
    intent:
      "Say that the price is not high, with nothing but the words for not and expensive. Do not use the word for cheap.",
  },
  {
    id: "core-very-cheap",
    meaning: "It's very cheap",
    sentence: "statement",
    situation:
      "You tell a friend about the food at the market near your home. Your friend asks about the prices.",
    intent: "Say that the price is very low, with nothing but the words for cheap and very.",
  },
  {
    id: "core-cheaper-than-this",
    meaning: "cheaper than this",
    sentence: "statement",
    situation:
      "Somebody shows you a room to rent, and it costs too much. They ask what kind of room you are looking for.",
    intent:
      'Name something with a lower price than the one in front of you, with nothing but the words for cheap, more than and this. Leave out the words for have and the question, because our line "Do you have a cheaper one?" already has them. It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-this-shop-is-cheap",
    meaning: "This shop is nice and cheap",
    sentence: "statement",
    situation:
      "You walk past a clothes shop with a friend who wants to buy a shirt. You know that its prices are low.",
    intent:
      'Say that the prices in this shop are low, with the words for shop, this and cheap. The word for cheap also means correct, so the line must not be heard as "this is the right shop". Add one small word only if that is needed.',
  },
  {
    id: "core-put-it-in-a-bag",
    meaning: "Put it in a bag, please",
    sentence: "statement",
    situation:
      "You buy fruit at the market and have nothing to carry it in. The seller holds it out to you.",
    intent:
      "Ask the seller to put what you bought in a plastic bag for you, with nothing but the words for put in, bag and for me and the softening word for please, because it sounds like an order without them.",
  },
  {
    id: "core-may-i-have-a-bag",
    meaning: "Can I have a bag, please?",
    sentence: "statement",
    situation:
      "You paid for a few things in a small shop and can't carry them all. You ask the staff.",
    intent:
      "Ask politely for a plastic bag, with nothing but the words for may I have and bag, and the softening word for please.",
  },
  {
    id: "core-all-gone",
    meaning: "It's all gone",
    sentence: "statement",
    situation:
      "A friend comes to your table and asks for some of the mango sticky rice, but everybody has eaten it.",
    intent:
      "Say that nothing is left, with nothing but the words for all gone and already. Do not name what it was, and do not say sorry.",
  },
  {
    id: "core-rice-all-gone",
    meaning: "The rice is all gone",
    sentence: "statement",
    situation:
      "You have dinner at home with friends. One of them wants more rice, but the pot is empty.",
    intent: "Say that no rice is left, with nothing but the words for rice, all gone and already.",
  },
  {
    id: "core-water-has-run-out",
    meaning: "The water has run out",
    sentence: "statement",
    situation:
      "The big bottle of drinking water at work is empty. You tell a colleague who comes with a glass.",
    intent:
      "Say that no drinking water is left, with nothing but the words for water, all gone and already. It is about water to drink and not about the tap.",
  },
  {
    id: "core-not-enough",
    meaning: "It's not enough",
    sentence: "statement",
    situation: "You and a friend put your coins together for the bus and count them twice.",
    intent:
      "Say that the amount is too small, with nothing but the words for not and enough. Name neither food nor money.",
  },
  {
    id: "core-very-good",
    meaning: "It's very good",
    sentence: "statement",
    situation: "A colleague asks how your new Thai class is, and you are happy with it.",
    intent:
      "Say that something is very good, with nothing but the words for good and very. It is not about food, so do not use the word for delicious.",
  },
  {
    id: "core-is-it-good",
    meaning: "Is it good?",
    sentence: "question",
    situation:
      "A friend tells you about the hotel where they stayed. You want to know whether you should go there too.",
    intent:
      "Ask whether something is good, with nothing but the word for good and the question word. It is not about food, so do not use the word for delicious.",
  },
  {
    id: "core-really-is-delicious",
    meaning: "It really is delicious",
    sentence: "statement",
    situation: "A friend told you about a noodle stall. You try it, and your friend was right.",
    intent:
      "Say that the food is truly delicious, with nothing but the words for delicious and true or really. Do not use the words for very or extremely, because other lines have them.",
  },
  {
    id: "core-not-true",
    meaning: "That's not true",
    sentence: "statement",
    situation:
      "A friend has read that people from abroad can never learn Thai. You smile and do not agree.",
    intent:
      "Say that what somebody has read is not true, in a calm and friendly way, with nothing but the words for not and true.",
  },
  {
    id: "core-bigger-than-this",
    meaning: "bigger than this",
    sentence: "statement",
    situation:
      "You look at a bag at a market stall, and it is too small. The seller asks which size you want.",
    intent:
      "Name something of a larger size than the one in front of you, with nothing but the words for big, more than and this. Leave out the words for have, size and the question. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-one-is-better",
    meaning: "It's better",
    sentence: "statement",
    situation:
      "You have looked at two rooms to rent. A friend asks what you think of the second one.",
    intent:
      "Say that one of two things is better than the other, with nothing but the words for good and more than. It compares two things. It does not say that something has improved, and it does not say what somebody would rather do.",
  },
  {
    id: "core-lots-of-people",
    meaning: "There are lots of people",
    sentence: "statement",
    situation: "You are at a night market. A friend asks on the phone what it is like there.",
    intent: "Say that a place is full of people, with nothing but the words for people and a lot.",
  },
  {
    id: "core-too-much",
    meaning: "That's too much",
    sentence: "statement",
    situation:
      "You share a big pot of food with a friend of your age. The friend puts a third spoon of rice on your plate, and you both laugh.",
    intent:
      'Say with a smile that the amount is more than you want, with nothing but the word for a lot, the word for too and the word for already, which makes it friendly. It is about an amount and not about a price. For "too", use the short everyday word that stands after the describing word.',
  },
  {
    id: "core-lots-of-cars",
    meaning: "There are a lot of cars",
    sentence: "statement",
    situation:
      "You cross a big street with a friend who visits the city for the first time. You say what you see, so that they take care.",
    intent:
      "Say that there are many cars on the road, with nothing but the words for car and a lot. Do not use the fixed expression for a traffic jam.",
  },
  {
    id: "core-big-room",
    meaning: "a big room",
    sentence: "statement",
    situation:
      "You want to rent a room for two people. The owner asks what kind of room you are looking for.",
    intent:
      "Name a room that is big, with nothing but the words for room and big. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-too-big",
    meaning: "It's too big",
    sentence: "statement",
    situation:
      "You try on a shirt at the market, and it hangs loose. The seller asks whether it fits.",
    intent:
      'Say that it is bigger than you want, with nothing but the word for big and the short word for too, built like our line "It\'s too small". For "too", use the short everyday word that stands after the describing word.',
  },
  {
    id: "core-small-room",
    meaning: "a small room",
    sentence: "statement",
    situation:
      "You travel alone and need only a bed. The staff at a guesthouse ask what kind of room you want.",
    intent:
      "Name a room that is small, with nothing but the words for room and small. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-smaller-than-this",
    meaning: "smaller than this",
    sentence: "statement",
    situation:
      "You look at a fan in a shop, and it is too big for your room. The seller asks which size you want.",
    intent:
      "Name something of a smaller size than the one in front of you, with nothing but the words for small, more than and this. Leave out the words for have, size and the question. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-too-hard",
    meaning: "That's a little too strong",
    sentence: "statement",
    situation: "You are having a Thai massage, and the pressure is stronger than you like.",
    intent:
      'Say that the pressure is a little stronger than you want, with nothing but the word for strong (force), the short word for too and the word for a little, which makes it polite. It is about force and not about something difficult. For "too", use the short everyday word that stands after the describing word.',
  },
  {
    id: "core-not-too-hard",
    meaning: "Not too hard, please",
    sentence: "statement",
    situation:
      "Your Thai massage is about to begin. You tell the masseuse that you like it gentle.",
    intent:
      'Ask for not too much pressure, with nothing but the words for no need to, strong (force) and very. It is about force and not about something difficult. Do not use the word for gentle, because another line has it. For "too", use the short everyday word that stands after the describing word.',
  },
  {
    id: "core-beautiful-room",
    meaning: "a beautiful room",
    sentence: "statement",
    situation: "A friend sends you a photo from a hotel and asks what you see. You name it.",
    intent:
      "Name a room that is beautiful, with nothing but the words for room and beautiful. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-thai-is-difficult",
    meaning: "Thai is difficult",
    sentence: "statement",
    situation: "A Thai friend asks how your lessons are going.",
    intent:
      "Say that the Thai language is difficult, with nothing but the words for Thai language and difficult.",
  },
  {
    id: "core-not-difficult",
    meaning: "It's not difficult",
    sentence: "statement",
    situation: "You cook a simple egg dish, and a friend asks whether it is hard to make.",
    intent:
      "Say that something is not difficult, with nothing but the words for not and difficult. Do not use the word for easy, because another line has it.",
  },
  {
    id: "core-difficult-to-read",
    meaning: "It's difficult to read",
    sentence: "statement",
    situation: "You look at a menu written by hand. A friend asks why you are taking so long.",
    intent:
      "Say that the writing is difficult to read, with nothing but the words for read and difficult.",
  },
  {
    id: "core-what-time-finished",
    meaning: "What time will it be finished?",
    sentence: "question",
    situation:
      "You leave your clothes at the laundry shop in the morning. You ask the owner what time you can come back for them.",
    intent:
      "Ask what time it will be finished, with nothing but the word for finished and the words for what time. Leave out the clothes and the word for will.",
  },
  {
    id: "core-raining-again",
    meaning: "It's raining again",
    sentence: "statement",
    situation:
      "The rain stopped an hour ago. You look out of the café window with a friend, and it has started once more.",
    intent:
      "Say that it is raining again, with nothing but the words for rain, fall, again and already, the way people say that something has happened once more.",
  },
  {
    id: "core-hungry-already",
    meaning: "I'm hungry now",
    sentence: "statement",
    situation:
      "It is only eleven, and lunch with your colleague is at twelve. You tell them that you can't wait.",
    intent:
      "Say that you are hungry now and were not before, with nothing but the words for hungry and already.",
  },
  {
    id: "core-not-hungry-yet",
    meaning: "I'm not hungry yet",
    sentence: "statement",
    situation: "A friend asks whether you want to go for dinner now. You had a late lunch.",
    intent: "Say that you are not hungry yet, with nothing but the words for not yet and hungry.",
  },
  {
    id: "core-already-full",
    meaning: "I'm already full",
    sentence: "statement",
    situation: "You eat at a friend's home, and their mother wants to give you more rice.",
    intent:
      "Say that you are full already, with nothing but the words for full (after eating) and already. Leave out no and thank you.",
  },
  {
    id: "core-not-full-yet",
    meaning: "I'm not full yet",
    sentence: "statement",
    situation:
      "You share dinner with friends, and somebody asks whether you have had enough. You would like one more dish.",
    intent:
      "Say that you are not full yet, with nothing but the words for not yet and full (after eating).",
  },
  {
    id: "core-tired-want-to-rest",
    meaning: "I'm tired now, I want to rest",
    sentence: "statement",
    situation: "You have walked around the city all day with a friend, who asks where to go next.",
    intent:
      "Say that you are tired by now and want to rest, with nothing but the words for tired, already, want to and rest. No word for and or because.",
  },
  {
    id: "core-not-tired-yet",
    meaning: "I'm not tired yet",
    sentence: "statement",
    situation:
      "You are out for a long walk with a friend, who asks whether you need a break. You can go on.",
    intent: "Say that you are not tired yet, with nothing but the words for not yet and tired.",
  },
  {
    id: "core-hurts-a-lot",
    meaning: "It hurts a lot",
    sentence: "statement",
    situation: "In Muay Thai class a kick lands on your thigh. Your trainer asks how it feels.",
    intent:
      'Say that it hurts a lot, with nothing but the words for hurt and very. Use the word for hurt as in "It hurts here", not the one for a headache.',
  },
  {
    id: "core-doesnt-hurt",
    meaning: "It doesn't hurt",
    sentence: "statement",
    situation:
      "You get a Thai massage, and the masseuse asks whether she presses too hard. It feels fine.",
    intent:
      'Say that it doesn\'t hurt, with nothing but the words for not and hurt. Use the word for hurt as in "It hurts here", not the one for a headache.',
  },
  {
    id: "core-are-you-free-now",
    meaning: "Are you free now?",
    sentence: "question",
    situation:
      "You want to go for a coffee, and you ask a friend at the next desk whether they have time.",
    intent:
      "Ask somebody whether they are free now, with nothing but the words for now and free and the yes or no question word. Leave out you.",
  },
  {
    id: "core-open-now",
    meaning: "Are you open now?",
    sentence: "question",
    situation:
      "You call a small restaurant in the afternoon. You want to know whether it is worth the walk.",
    intent:
      "Ask whether the place is open now, with nothing but the words for now and open and the yes or no question word. Leave out the shop.",
  },
  {
    id: "core-cant-go-now",
    meaning: "I can't go now",
    sentence: "statement",
    situation: "A friend calls and wants you to come out with them. You are still working.",
    intent:
      "Say that you can't go now, with nothing but the words for now, go, not and can, built like \"I can't go today\".",
  },
  {
    id: "core-go-in-a-moment",
    meaning: "I'll go in a moment",
    sentence: "statement",
    situation:
      "A friend reminds you to go down and get your parcel. You want to finish your coffee before that.",
    intent:
      "Say that you will go in a moment, with nothing but the words for in a moment and go. Leave out the word for will.",
  },
  {
    id: "core-back-in-a-moment",
    meaning: "I'll be back in a moment",
    sentence: "statement",
    situation:
      "You sit in a café with a friend, and you get up to fetch something from the shop next door.",
    intent:
      "Say that you will be back in a moment, with nothing but the words for in a moment and come. Use the plain verb for come, without the word for go back and without the word for will.",
  },
  {
    id: "core-do-it-in-a-moment",
    meaning: "I'll do it in a moment",
    sentence: "statement",
    situation: "Your partner asks you to wash the dishes. You want to sit for a minute more.",
    intent:
      "Say that you will do it in a moment, with nothing but the words for in a moment and do. Leave out it and the word for will.",
  },
  {
    id: "core-eat-first",
    meaning: "Let me eat first",
    sentence: "statement",
    situation:
      "A friend asks whether you are ready to go out. Your food has just come, and you want to have your meal before you leave.",
    intent:
      "Ask the friend to let you have your meal first, with nothing but the short word that asks for something (may I), then the words for eat, rice and first. Keep the word for rice, because it makes it a meal.",
  },
  {
    id: "core-not-free-today",
    meaning: "I'm not free today",
    sentence: "statement",
    situation:
      "A neighbour asks whether you want to go to the market together. You have to work all day.",
    intent: "Say that you are not free today, with nothing but the words for today, not and free.",
  },
  {
    id: "core-free-tomorrow",
    meaning: "Are you free tomorrow?",
    sentence: "question",
    situation:
      "You want to have lunch with a colleague, and you ask whether they have time the next day.",
    intent:
      'Ask somebody whether they are free tomorrow, with nothing but the words for tomorrow and free and the yes or no question word, built like "Are you free tonight?".',
  },
  {
    id: "core-where-go-yesterday",
    meaning: "Where did you go yesterday?",
    sentence: "question",
    situation:
      "A friend was out all day and did not answer your messages. You ask them about it the next morning.",
    intent:
      "Ask where somebody went yesterday, with nothing but the words for yesterday, go and where, and the word for come at the end that shows that they are back. Use the short everyday word for where.",
  },
  {
    id: "core-rained-yesterday",
    meaning: "It rained yesterday",
    sentence: "statement",
    situation:
      "A friend calls and asks how your day at the beach was yesterday. You were in your room all day.",
    intent:
      "Say that it rained yesterday, with nothing but the words for yesterday, rain and fall.",
  },
  {
    id: "core-arrived-yesterday",
    meaning: "I arrived yesterday",
    sentence: "statement",
    situation: "A Thai friend calls and asks whether you are in Bangkok already.",
    intent:
      "Say that you arrived yesterday, with nothing but the words for come, arrive and yesterday.",
  },
  {
    id: "core-one-more-night",
    meaning: "one more night",
    sentence: "statement",
    situation:
      "You like the guesthouse, and the person at the desk asks how much longer you want to stay.",
    intent:
      "Say one more night, with nothing but the words for one more, one and night (for counting). Leave out stay and please. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-one-day",
    meaning: "one day",
    sentence: "statement",
    situation: "You rent a scooter, and the man at the shop asks for how many days.",
    intent:
      'Say one day, with nothing but the words for one and day, built like "Three days". It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-two-more-days",
    meaning: "two more days",
    sentence: "statement",
    situation:
      "A neighbour asks how much longer you are in town. You leave the day after tomorrow.",
    intent:
      'Say two more days, with nothing but the words for more, two and day, built like "Two more weeks". It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-this-month",
    meaning: "this month",
    sentence: "statement",
    situation: "A friend asks when your family is coming to visit you. They come in a week or two.",
    intent:
      'Say this month, with nothing but the words for month and this, built like "next month". It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-two-more-months",
    meaning: "two more months",
    sentence: "statement",
    situation: "A new friend asks how much longer you are staying in Thailand.",
    intent:
      'Say two more months, with nothing but the words for more, two and month, built like "Two more weeks". It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-five-minutes",
    meaning: "five minutes",
    sentence: "statement",
    situation: "You walk to the station every day. A colleague asks how long it takes.",
    intent:
      'Say five minutes, with nothing but the words for five and minute. Leave out the word for more, which would make it "in five minutes". It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-wait-ten-minutes",
    meaning: "Please wait ten minutes",
    sentence: "statement",
    situation: "A friend is already at the restaurant and calls you. You are still on the way.",
    intent:
      "Ask somebody kindly to wait ten minutes, with nothing but the words for wait, ten and minute and the friendly ending for okay. Keep that ending, because without it the line sounds like an order.",
  },
  {
    id: "core-how-many-minutes",
    meaning: "How many minutes?",
    sentence: "question",
    situation:
      "You order noodles to take away, and the cook says that you have to wait. You ask how long.",
    intent:
      "Ask how many minutes, with nothing but the words for how many and minute. Leave out the words for more and wait.",
  },
  {
    id: "core-near-here",
    meaning: "near here",
    sentence: "statement",
    situation: "A friend asks where your favourite café is. It is just around the corner.",
    intent:
      'Say near here the way people say it every day, with nothing but the word for near and a short word for here or this. The word for near must be in it, and it may be said twice if that is more natural. Avoid the other word for around here, as in "I live near here", because it does not have the word for near. It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-near-home",
    meaning: "near home",
    sentence: "statement",
    situation: "A colleague asks where you go to the gym. It is a short walk from where you live.",
    intent:
      "Say near home, with nothing but the words for near and home. Leave out my. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-too-far",
    meaning: "It's too far",
    sentence: "statement",
    situation:
      "A friend wants to walk to the night market. It is an hour on foot, and you would rather take a taxi.",
    intent:
      'Say that it is too far, with nothing but the word for far and the short word for too (more than wanted), built like "It\'s too small". For "too", use the short everyday word that stands after the describing word.',
  },
  {
    id: "core-on-the-left",
    meaning: "on the left",
    sentence: "statement",
    situation: "You ride home in a taxi, and the driver asks on which side your building is.",
    intent:
      "Say on the left, with nothing but the word for side or way and the word for left. Leave out the verb for is at. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-left-or-right",
    meaning: "Left or right?",
    sentence: "question",
    situation:
      "A friend leads you to their home by phone. You stand at a corner and ask which way to go.",
    intent:
      "Ask whether it is left or right, with nothing but the words for left, or and right. Leave out turn.",
  },
  {
    id: "core-on-the-right",
    meaning: "on the right",
    sentence: "statement",
    situation: "A friend looks for the entrance of your building and asks on which side it is.",
    intent:
      "Say on the right, with nothing but the word for side or way and the word for right (the side). Leave out the verb for is at. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-shop-on-the-right",
    meaning: "The shop is on the right",
    sentence: "statement",
    situation:
      "You walk to a coffee shop with a friend who has never been there. You tell them where to look.",
    intent:
      "Say that the shop is on the right, with nothing but the words for shop, is at, side or way, and right (the side).",
  },
  {
    id: "core-straight-then-left",
    meaning: "Go straight, then turn left",
    sentence: "statement",
    situation: "You ride home on a motorbike taxi and tell the driver the way.",
    intent:
      "Tell the driver to go straight and then turn left, with nothing but the words for go straight, then, turn and left. It needs no softening word, like the other directions that we have.",
  },
  {
    id: "core-straight-a-bit-more",
    meaning: "Go straight a bit more",
    sentence: "statement",
    situation:
      "Your taxi slows down too early. Your building is a little further along the same street.",
    intent:
      "Tell the driver to go straight a bit more, with nothing but the words for go straight, more and a little.",
  },
  {
    id: "core-turn-here",
    meaning: "Turn here, please",
    sentence: "statement",
    situation:
      "You sit in a taxi and see the small street where you live. You tell the driver in time.",
    intent:
      'Tell the driver to turn here, with nothing but the words for turn and here (this exact spot). Leave out left and right. It needs no softening word, like "Turn left, please".',
  },
  {
    id: "core-can-i-park-here",
    meaning: "Can I park here?",
    sentence: "question",
    situation:
      "You come to a café on your scooter and ask the guard whether you may leave it in front.",
    intent:
      "Ask whether you can park here, with nothing but the words for park, here (this exact spot) and can and the yes or no question word. Leave out the scooter.",
  },
  {
    id: "core-park-the-motorbike",
    meaning: "park the motorbike",
    sentence: "statement",
    situation:
      "You arrive at a restaurant with a friend, who asks what you still have to do before you come in.",
    intent:
      'Say park the motorbike, with nothing but the words for park and motorbike. Use the everyday word for motorbike, as in "I\'d like to rent a scooter". It is a few words that go together and no whole sentence.',
    isPiece: true,
  },
  {
    id: "core-what-time-arrive",
    meaning: "What time do we arrive?",
    sentence: "question",
    situation: "You are on the bus to Chiang Mai and ask the conductor when you get there.",
    intent:
      'Ask what time the bus arrives, with nothing but the word for arrive and the words for what time. Leave out we and the bus. The same words can also mean "until what time", so the line must sound like a question about getting there.',
  },
  {
    id: "core-waiting-for-the-car",
    meaning: "I'm waiting for the car",
    sentence: "statement",
    situation:
      "You have called a car and stand in front of your building. A neighbour asks what you are doing there.",
    intent:
      "Say that you are waiting for the car, with nothing but the words for wait and car. Leave out the word for right now.",
  },
  {
    id: "core-the-car-is-here",
    meaning: "The car is here",
    sentence: "statement",
    situation:
      "You and a friend wait for the car that you called. You see it turn into your street.",
    intent: "Say that the car has come, with nothing but the words for car, come and already.",
  },
  {
    id: "core-motorbike-is-broken",
    meaning: "The motorbike is broken",
    sentence: "statement",
    situation:
      "The motorbike that you rented does not start in the morning. You call the rental shop.",
    intent:
      "Say that the motorbike is broken, with nothing but the words for motorbike and broken. Leave out my and already.",
  },
  {
    id: "core-friends-home",
    meaning: "a friend's home",
    sentence: "statement",
    situation: "A colleague asks where you had dinner last night. A friend had cooked for you.",
    intent:
      "Say a friend's home, with nothing but the words for home and friend, home first. The other way round it means neighbour. Leave out the word for of. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-free-room",
    meaning: "a vacant room",
    sentence: "statement",
    situation:
      "You look for a place to stay, and a friend asks what the guesthouse owner has just shown you.",
    intent:
      "Say a free room, one that nobody has taken, with nothing but the words for room and free (vacant). Leave out have. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-going-to-the-restroom",
    meaning: "I'm going to the restroom",
    sentence: "statement",
    situation:
      "You sit at a restaurant with friends and get up from the table. Somebody asks where you are going.",
    intent:
      "Say that you are going to the restroom, with nothing but the words for go and restroom.",
  },
  {
    id: "core-renting-a-room",
    meaning: "I'm renting a room",
    sentence: "statement",
    situation: "A new friend asks whether you stay at a hotel. You have a room by the month.",
    intent:
      "Say that you have a room that you rent at the moment, with nothing but the words for rent and room and the small word after them that shows that it goes on. Without it the line is heard as coming to rent a room.",
  },
  {
    id: "core-rent-for-a-month",
    meaning: "I'll rent it for a month",
    sentence: "statement",
    situation:
      "You have found a scooter that you like, and the owner of the rental shop asks for how long you want it.",
    intent:
      "Say that you rent it for one month, with nothing but the words for rent, one and month. Leave out it, for and will.",
  },
  {
    id: "core-air-con-is-broken",
    meaning: "The air con is broken",
    sentence: "statement",
    situation:
      "It is hot in your room, and the air con does not start. You tell the person at the desk.",
    intent:
      "Say that the air con is broken, with nothing but the words for air conditioner and broken. Use the short everyday word for air conditioner, and leave out already.",
  },
  {
    id: "core-room-with-air-con",
    meaning: "a room with air con",
    sentence: "statement",
    situation:
      "The guesthouse has rooms with a fan and rooms with air con. The owner asks which kind you want.",
    intent:
      "Say a room with air con, as the name of that kind of room, with nothing but the words for room and air conditioner. Leave out with and have. It is a few words that go together and no whole sentence.",
    isPiece: true,
  },
  {
    id: "core-broken-again",
    meaning: "It's broken again",
    sentence: "statement",
    situation:
      "The washing machine in your building was repaired last week. Today it has stopped once more, and you and a neighbour stand in front of it.",
    intent:
      "Say that it is broken again, with nothing but the words for broken, again and already, the way people say that something has happened once more. Keep the word for again, because broken with already alone can mean that somebody has died.",
  },
];

export const coreUses: Readonly<Record<string, readonly CoreUse[]>> = {
  "yes-or-no": [
    { word: "build-can-i" },
    { line: "core-do-you-have-water" },
    { answer: "Do you want to go?", to: "never-been" },
  ],
  "word-what": [
    { phrase: "whats-this" },
    { line: "core-what-to-eat" },
    { answer: "What do you like most?", to: "like-thailand" },
  ],
  "word-where": [
    { phrase: "where-toilet" },
    { phrase: "where-off-to" },
    { phrase: "where-buy-ticket" },
  ],
  "word-who": [
    { line: "core-who-going-with" },
    { line: "core-who-is-coming" },
    { line: "core-who-waiting-for" },
  ],
  "word-why-question": [
    { phrase: "why" },
    { line: "core-why-not-going" },
    { line: "core-why-learning-thai" },
  ],
  "word-when": [
    { line: "core-when-go-back" },
    { line: "core-when-are-you-free" },
    { line: "core-when-finished" },
  ],
  "word-what-time": [
    { phrase: "what-time-open" },
    { line: "core-what-time-meet" },
    { answer: "What time are you coming tomorrow?", to: "see-you-tomorrow" },
  ],
  "word-how": [
    { phrase: "how-to-get-there" },
    { line: "core-how-to-use-it" },
    { line: "core-how-to-eat-this" },
  ],
  "word-how-much": [
    { phrase: "how-much" },
    { line: "core-how-much-for-two" },
    { line: "core-how-much-water" },
  ],
  "word-how-many": [
    { answer: "How many people?", to: "admission-fee" },
    { line: "core-how-many-nights" },
    { answer: "For how many days?", to: "rent-a-scooter" },
  ],
  "word-right-correct": [
    { line: "core-this-shop-right" },
    { line: "core-is-that-right" },
    { line: "core-not-this-one" },
  ],
  "word-not": [
    { line: "core-cant-go" },
    { line: "core-dont-want-it" },
    { answer: "We don't have any.", to: "fried-egg" },
  ],
  "word-already-word": [
    { phrase: "eaten-already" },
    { phrase: "paid-already" },
    { line: "core-already-bought-it" },
  ],
  "word-not-yet-word": [
    { line: "core-havent-eaten-yet" },
    { answer: "It's not ready yet.", to: "laundry-ready" },
    { phrase: "food-not-here" },
  ],
  "word-again": [
    { phrase: "one-more-please" },
    { phrase: "say-that-again" },
    { answer: "Come again!", to: "have-to-go-now" },
  ],
  "word-ever": [
    { line: "core-ever-eaten-this" },
    { line: "core-been-there-already" },
    { line: "core-never-been-there" },
  ],
  "word-also": [
    { line: "core-me-too-please" },
    { line: "core-this-one-too" },
    { line: "core-want-to-go-too" },
  ],
  "word-with-someone": [
    { answer: "I go out with friends.", to: "at-the-weekend" },
    { line: "core-chicken-and-pork" },
    { line: "core-eating-with-a-friend" },
  ],
  "word-or": [
    { line: "core-chicken-or-pork" },
    { line: "core-hot-or-iced" },
    { answer: "For today or tomorrow?", to: "ticket-to-chiang-mai" },
  ],
  "word-but": [
    { line: "core-delicious-but-spicy" },
    { line: "core-want-to-go-but-cant" },
    { line: "core-beautiful-but-expensive" },
  ],
  "word-because": [
    { line: "core-because-its-raining" },
    { line: "core-because-i-like-it" },
    { line: "core-cant-go-have-to-work" },
  ],
  "word-from": [
    { phrase: "where-from" },
    { line: "core-far-from-here" },
    { line: "core-walked-from-home" },
  ],
  "word-only": [{ phrase: "thats-all" }, { line: "core-just-one" }, { line: "core-only-two-days" }],
  "word-go-ahead": [
    { line: "core-go-ahead-and-eat" },
    { answer: "Have a seat.", to: "eat-here" },
    { line: "core-not-spicy-at-all" },
  ],
  "word-okay-friendly": [
    { phrase: "im-off-see-you" },
    { line: "core-wait-here-okay" },
    { line: "core-not-spicy-okay" },
  ],
  "word-please-softens": [
    { line: "core-help-me-with-this" },
    { line: "core-slower-please" },
    { line: "core-wait-a-little" },
  ],
  "word-may-i-have": [
    { line: "core-may-i-have-water" },
    { line: "core-may-i-have-this-one" },
    { phrase: "have-a-look" },
  ],
  "word-this": [
    { answer: "This one.", to: "which-do-you-like" },
    { phrase: "have-this-one" },
    { phrase: "how-much" },
  ],
  "word-that": [
    { line: "core-that-one" },
    { line: "core-that-shop" },
    { line: "core-how-much-that-one" },
  ],
  "word-like-this": [
    { phrase: "like-this" },
    { line: "core-do-it-like-this" },
    { line: "core-not-like-this" },
  ],
  "word-count-things": [
    { answer: "This one.", to: "which-do-you-like" },
    { line: "core-these-two" },
    { phrase: "take-two" },
  ],
  "word-count-people": [
    { phrase: "table-for-two" },
    { answer: "How many people?", to: "admission-fee" },
    { line: "core-a-thai-person" },
  ],
  "word-every": [
    { word: "word-every-day" },
    { word: "word-everyone" },
    { line: "core-every-month" },
  ],
  "word-altogether": [
    { line: "core-how-much-altogether" },
    { line: "core-pay-for-all" },
    { line: "core-take-all" },
  ],
  "word-i": [{ line: "core-i-like-it" }, { line: "core-wait-here" }, { line: "core-my-friend" }],
  "word-you-older": [
    { line: "core-are-you-free" },
    { line: "core-where-are-you-going" },
    { line: "core-do-you-live-here" },
  ],
  "word-name": [
    { phrase: "whats-your-name" },
    { phrase: "my-name-sam" },
    { line: "core-whats-this-shops-name" },
  ],
  "word-be": [
    { line: "core-are-you-thai" },
    { line: "core-were-friends" },
    { answer: "What's wrong?", to: "dont-feel-well" },
  ],
  "word-thai": [
    { line: "core-thai-food" },
    { word: "build-speak-thai" },
    { line: "core-a-thai-person" },
  ],
  "word-friend": [
    { line: "core-my-friend" },
    { line: "core-a-thai-friend" },
    { line: "core-meet-a-friend" },
  ],
  "word-partner": [
    { answer: "Do you have a partner?", to: "not-married-yet" },
    { phrase: "came-with-partner" },
    { line: "core-my-partner-is-thai" },
  ],
  "word-together": [
    { answer: "Let's go together!", to: "id-like-to-go" },
    { phrase: "lets-go-eat" },
    { answer: "See you!", to: "see-you-tomorrow" },
  ],
  "word-alone": [
    { line: "core-did-you-come-alone" },
    { answer: "No, I live alone.", to: "live-with-family" },
    { line: "core-eat-alone" },
  ],
  "word-do-can": [
    { line: "core-can-i-go" },
    { line: "core-cant-go" },
    { line: "core-cant-eat-it" },
  ],
  "word-do-want": [
    { line: "core-want-to-eat-it" },
    { phrase: "id-like-to-go" },
    { line: "core-dont-want-to-go" },
  ],
  "word-have-to": [
    { phrase: "have-to-go-now" },
    { line: "core-have-to-work" },
    { line: "core-dont-have-to-pay" },
  ],
  "word-will": [
    { line: "core-ill-go-tomorrow" },
    { line: "core-will-you-go" },
    { line: "core-what-will-you-eat" },
  ],
  "word-do-have": [
    { line: "core-do-you-have-water" },
    { answer: "We don't have any.", to: "fried-egg" },
    { line: "core-is-there-a-restroom" },
  ],
  "word-do-take": [
    { phrase: "have-this-one" },
    { phrase: "take-two" },
    { line: "core-dont-want-it" },
  ],
  "word-do-give": [
    { line: "core-give-it-to-a-friend" },
    { line: "core-do-it-for-me" },
    { line: "core-open-it-for-me" },
  ],
  "word-do-use": [
    { line: "core-how-to-use-it" },
    { phrase: "doesnt-work" },
    { line: "core-can-i-use-this" },
  ],
  "word-do-make": [
    { phrase: "what-are-you-doing" },
    { word: "word-cooking" },
    { line: "core-do-it-like-this" },
  ],
  "build-put-in": [
    { line: "core-put-in-an-egg" },
    { phrase: "no-chili" },
    { line: "core-put-in-ice" },
  ],
  "word-do-try": [
    { word: "build-want-to-try" },
    { phrase: "try-it-on" },
    { line: "core-try-this-one" },
  ],
  "word-do-go": [{ phrase: "id-like-to-go" }, { line: "core-cant-go" }, { phrase: "where-off-to" }],
  "word-do-come": [
    { line: "core-im-coming-tomorrow" },
    { line: "core-came-with-a-friend" },
    { answer: "Come and eat!", to: "not-yet-hungry" },
  ],
  "word-go-back": [
    { line: "core-going-back-home" },
    { line: "core-going-back-to-room" },
    { line: "core-when-go-back" },
  ],
  "word-do-look": [
    { phrase: "see-the-room" },
    { phrase: "just-looking" },
    { word: "word-watch-muay-thai" },
  ],
  "word-do-sit": [
    { phrase: "can-i-sit-here" },
    { line: "core-sit-here" },
    { line: "core-sit-and-wait" },
  ],
  "word-do-walk": [
    { line: "core-walking-home" },
    { word: "use-can-i-walk-there" },
    { line: "core-walk-slowly" },
  ],
  "word-do-wait": [
    { line: "core-wait-here" },
    { phrase: "wait-a-moment" },
    { line: "core-waiting-for-friend" },
  ],
  "word-do-stop": [
    { phrase: "rain-has-stopped" },
    { line: "core-stop-and-rest" },
    { line: "core-shop-off-today" },
  ],
  "word-do-open": [
    { line: "core-turn-on-air-con" },
    { line: "core-open-yet" },
    { line: "core-is-shop-open" },
  ],
  "word-do-close": [
    { line: "core-turn-off-air-con" },
    { line: "core-already-closed" },
    { phrase: "what-time-close" },
  ],
  "word-do-eat": [
    { line: "core-want-to-eat-it" },
    { line: "core-cant-eat-it" },
    { line: "core-can-i-eat-this" },
  ],
  "word-do-drink": [
    { line: "core-want-to-drink-water" },
    { line: "core-drink-coffee" },
    { word: "use-dont-drink" },
  ],
  "word-do-sleep": [
    { line: "core-want-to-sleep" },
    { phrase: "cant-sleep" },
    { word: "use-off-to-bed" },
  ],
  "word-rest": [
    { line: "core-want-to-rest" },
    { answer: "Rest first.", to: "leg-hurts" },
    { line: "core-stay-two-nights" },
  ],
  "word-do-work": [
    { line: "core-going-to-work" },
    { line: "core-work-here" },
    { line: "core-not-working-today" },
  ],
  "word-do-laundry": [
    { line: "core-do-laundry-here" },
    { line: "core-how-much-laundry" },
    { line: "core-doing-laundry-today" },
  ],
  "word-do-speak": [
    { word: "build-speak-thai" },
    { phrase: "speak-slowly" },
    { line: "core-cant-speak-it" },
  ],
  "word-call-over": [
    { phrase: "what-dish-is-this" },
    { line: "core-call-a-car" },
    { line: "core-call-friend-over" },
  ],
  "word-do-understand": [
    { phrase: "dont-understand" },
    { phrase: "do-you-understand" },
    { phrase: "i-understand" },
  ],
  "word-do-know": [
    { phrase: "dont-know" },
    { answer: "I don't know yet.", to: "how-long-staying" },
    { line: "core-do-you-know" },
  ],
  "word-do-remember": [
    { line: "core-cant-remember" },
    { line: "core-do-you-remember" },
    { line: "core-remember-now" },
  ],
  "word-learn": [
    { phrase: "learning-thai" },
    { line: "core-learning-muay-thai" },
    { line: "core-want-to-learn" },
  ],
  "word-do-read": [
    { line: "core-cant-read-thai" },
    { line: "core-reading-a-book" },
    { line: "core-read-this-for-me" },
  ],
  "word-do-like": [
    { line: "core-like-this-one" },
    { phrase: "like-it-a-lot" },
    { line: "core-dont-like-it" },
  ],
  "word-do-help": [
    { line: "core-help-me-with-this" },
    { line: "core-can-you-help" },
    { line: "core-help-me-look-at-this" },
  ],
  "word-do-meet": [
    { line: "core-meet-a-friend" },
    { phrase: "where-shall-we-meet" },
    { phrase: "see-you-tomorrow" },
  ],
  "word-travel": [
    { answer: "I go out with friends.", to: "at-the-weekend" },
    { line: "core-want-to-go-on-trip" },
    { line: "core-where-did-you-go-trip" },
  ],
  "word-fun": [
    { phrase: "is-it-fun" },
    { phrase: "that-was-fun" },
    { line: "core-learning-thai-is-fun" },
  ],
  "word-sea": [
    { line: "core-going-to-sea-tomorrow" },
    { line: "core-near-the-sea" },
    { phrase: "sea-is-beautiful" },
  ],
  "word-food": [{ line: "core-thai-food" }, { phrase: "can-i-order" }, { word: "word-restaurant" }],
  "word-rice": [
    { word: "build-eat-a-meal" },
    { phrase: "another-plate-of-rice" },
    { word: "order-khao-pad-chicken" },
  ],
  "word-chicken": [
    { word: "order-khao-pad-chicken" },
    { word: "word-grilled-chicken" },
    { line: "core-dont-put-in-chicken" },
  ],
  "word-pork": [
    { line: "core-put-in-pork" },
    { phrase: "dont-eat-pork" },
    { word: "order-khao-pad-pork" },
  ],
  "word-fish": [
    { line: "core-eat-fish" },
    { line: "core-deep-fried-fish" },
    { line: "core-how-much-is-this-fish" },
  ],
  "word-egg": [
    { line: "core-put-in-an-egg" },
    { word: "boiled-egg" },
    { line: "core-egg-fried-rice" },
  ],
  "word-vegetables": [
    { line: "core-stir-fried-vegetables" },
    { line: "core-put-in-vegetables" },
    { line: "core-no-vegetables" },
  ],
  "word-stir-fried": [
    { word: "word-fried-rice" },
    { line: "core-stir-fried-vegetables" },
    { word: "order-khao-pad-chicken" },
  ],
  "word-grilled": [
    { word: "word-grilled-chicken" },
    { line: "core-grilled-beef" },
    { line: "core-grilled-or-deep-fried" },
  ],
  "word-deep-fried": [
    { line: "core-deep-fried-chicken" },
    { line: "core-deep-fried-pork" },
    { line: "core-deep-fried-fish" },
  ],
  "word-boiled": [{ word: "boiled-egg" }, { line: "core-rice-soup" }],
  "word-water": [
    { line: "core-may-i-have-water" },
    { line: "core-do-you-have-water" },
    { line: "core-hot-water" },
  ],
  "word-coffee": [
    { line: "core-iced-coffee" },
    { line: "core-hot-coffee" },
    { line: "core-coffee-shop" },
  ],
  "word-ice": [{ phrase: "less-ice" }, { line: "core-put-in-ice" }, { line: "core-no-ice" }],
  "word-iced": [
    { line: "core-iced-coffee" },
    { line: "core-cold-water" },
    { phrase: "aircon-not-cold" },
  ],
  "word-spicy": [
    { phrase: "not-spicy" },
    { line: "core-a-little-spicy" },
    { phrase: "is-this-one-spicy" },
  ],
  "word-sweet": [{ phrase: "less-sweet" }, { line: "core-not-sweet" }, { line: "core-too-sweet" }],
  "word-tasty": [
    { phrase: "delicious" },
    { answer: "Was it good?", to: "so-full" },
    { line: "core-food-here-is-delicious" },
  ],
  "word-order": [
    { phrase: "can-i-order" },
    { line: "core-already-ordered" },
    { phrase: "not-my-order" },
  ],
  "word-shop": [
    { line: "core-coffee-shop" },
    { line: "core-this-shop" },
    { line: "core-shop-is-closed" },
  ],
  "word-do-buy": [
    { line: "core-buying-water" },
    { line: "core-buy-this-one" },
    { line: "core-where-did-you-buy-it" },
  ],
  "build-pay": [
    { line: "core-pay-here" },
    { phrase: "paid-already" },
    { line: "core-pay-tomorrow" },
  ],
  "word-money": [
    { line: "core-no-money" },
    { line: "core-not-enough-money" },
    { line: "core-money-all-gone" },
  ],
  "word-is-expensive": [
    { phrase: "bit-expensive" },
    { line: "core-this-room-is-expensive" },
    { line: "core-not-expensive" },
  ],
  "word-is-cheap": [
    { line: "core-very-cheap" },
    { line: "core-cheaper-than-this" },
    { line: "core-this-shop-is-cheap" },
  ],
  "word-plastic-bag": [
    { phrase: "no-bag" },
    { line: "core-put-it-in-a-bag" },
    { line: "core-may-i-have-a-bag" },
  ],
  "word-all-gone": [
    { line: "core-all-gone" },
    { line: "core-rice-all-gone" },
    { line: "core-water-has-run-out" },
  ],
  "word-enough": [
    { phrase: "thats-enough" },
    { line: "core-not-enough" },
    { line: "core-not-enough-money" },
  ],
  "word-good": [{ line: "core-very-good" }, { word: "word-bad" }, { line: "core-is-it-good" }],
  "word-true": [
    { phrase: "really" },
    { line: "core-really-is-delicious" },
    { line: "core-not-true" },
  ],
  "word-very": [
    { line: "core-very-good" },
    { answer: "It's very hot.", to: "weather-today" },
    { phrase: "like-it-a-lot" },
  ],
  "too-much": [{ phrase: "bit-expensive" }, { phrase: "too-spicy" }, { phrase: "too-tight" }],
  "word-more-than": [
    { line: "core-cheaper-than-this" },
    { line: "core-bigger-than-this" },
    { line: "core-one-is-better" },
  ],
  "word-a-lot": [
    { line: "core-lots-of-people" },
    { line: "core-too-much" },
    { line: "core-lots-of-cars" },
  ],
  "word-not-much": [{ phrase: "less-spicy" }, { phrase: "less-sweet" }, { phrase: "less-ice" }],
  "word-big": [
    { line: "core-big-room" },
    { line: "core-too-big" },
    { line: "core-bigger-than-this" },
  ],
  "word-small": [
    { line: "core-small-room" },
    { phrase: "too-tight" },
    { line: "core-smaller-than-this" },
  ],
  "word-hot": [
    { answer: "It's very hot.", to: "weather-today" },
    { phrase: "so-hot-today" },
    { line: "core-hot-water" },
  ],
  "word-slow": [
    { phrase: "speak-slowly" },
    { line: "core-walk-slowly" },
    { line: "core-slower-please" },
  ],
  "word-hard-force": [
    { line: "core-too-hard" },
    { phrase: "harder-please" },
    { line: "core-not-too-hard" },
  ],
  "word-beautiful": [
    { phrase: "so-beautiful" },
    { line: "core-beautiful-room" },
    { phrase: "sea-is-beautiful" },
  ],
  "word-difficult": [
    { line: "core-thai-is-difficult" },
    { line: "core-not-difficult" },
    { line: "core-difficult-to-read" },
  ],
  "word-long-time": [
    { word: "use-long-wait" },
    { answer: "Not long.", to: "how-long-stop" },
    { phrase: "long-time-no-see" },
  ],
  "word-finished": [
    { answer: "It's ready.", to: "laundry-ready" },
    { answer: "It's not ready yet.", to: "laundry-ready" },
    { line: "core-what-time-finished" },
  ],
  "word-rain": [
    { phrase: "its-raining" },
    { phrase: "rain-has-stopped" },
    { line: "core-raining-again" },
  ],
  "word-hungry": [
    { line: "core-hungry-already" },
    { line: "core-not-hungry-yet" },
    { word: "word-thirsty" },
  ],
  "word-full": [
    { line: "core-already-full" },
    { phrase: "so-full" },
    { line: "core-not-full-yet" },
  ],
  "word-tired": [
    { line: "core-tired-want-to-rest" },
    { phrase: "are-you-tired" },
    { line: "core-not-tired-yet" },
  ],
  "word-hurts": [
    { phrase: "it-hurts-here" },
    { line: "core-hurts-a-lot" },
    { line: "core-doesnt-hurt" },
  ],
  "word-now": [
    { line: "core-are-you-free-now" },
    { line: "core-open-now" },
    { line: "core-cant-go-now" },
  ],
  "word-soon-word": [
    { line: "core-go-in-a-moment" },
    { line: "core-back-in-a-moment" },
    { line: "core-do-it-in-a-moment" },
  ],
  "word-before-word": [
    { line: "core-eat-first" },
    { phrase: "just-looking" },
    { phrase: "im-off-see-you" },
  ],
  "word-today": [
    { line: "core-not-free-today" },
    { phrase: "so-hot-today" },
    { answer: "It's closed today.", to: "can-i-go-in" },
  ],
  "word-tomorrow": [
    { phrase: "see-you-tomorrow" },
    { line: "core-ill-go-tomorrow" },
    { line: "core-free-tomorrow" },
  ],
  "word-yesterday": [
    { line: "core-where-go-yesterday" },
    { line: "core-rained-yesterday" },
    { line: "core-arrived-yesterday" },
  ],
  "word-night-count": [
    { phrase: "two-nights" },
    { line: "core-how-many-nights" },
    { line: "core-one-more-night" },
  ],
  "word-day": [
    { line: "core-one-day" },
    { answer: "For how many days?", to: "rent-a-scooter" },
    { line: "core-two-more-days" },
  ],
  "word-month": [
    { phrase: "for-one-month" },
    { line: "core-this-month" },
    { line: "core-two-more-months" },
  ],
  "word-minute": [
    { line: "core-five-minutes" },
    { line: "core-wait-ten-minutes" },
    { line: "core-how-many-minutes" },
  ],
  "word-here": [{ phrase: "stop-here" }, { line: "core-sit-here" }, { phrase: "it-hurts-here" }],
  "word-here-place": [{ phrase: "live-here" }, { phrase: "eat-here" }, { line: "core-work-here" }],
  "word-is-near": [
    { line: "core-near-the-sea" },
    { line: "core-near-here" },
    { line: "core-near-home" },
  ],
  "word-is-far": [
    { phrase: "is-it-far" },
    { answer: "Not far.", to: "is-it-far" },
    { line: "core-too-far" },
  ],
  "word-left-side": [
    { phrase: "turn-left-here" },
    { line: "core-on-the-left" },
    { line: "core-left-or-right" },
  ],
  "word-right-side": [
    { phrase: "turn-right-ahead" },
    { line: "core-on-the-right" },
    { line: "core-shop-on-the-right" },
  ],
  "word-go-straight": [
    { phrase: "go-straight" },
    { line: "core-straight-then-left" },
    { line: "core-straight-a-bit-more" },
  ],
  "word-turn": [
    { phrase: "turn-left-here" },
    { phrase: "turn-right-ahead" },
    { line: "core-turn-here" },
  ],
  "word-stop-vehicle": [
    { phrase: "stop-here" },
    { line: "core-can-i-park-here" },
    { line: "core-park-the-motorbike" },
  ],
  "word-arrive": [
    { phrase: "im-here" },
    { phrase: "there-yet" },
    { line: "core-what-time-arrive" },
  ],
  "word-car": [
    { line: "core-waiting-for-the-car" },
    { line: "core-the-car-is-here" },
    { line: "core-call-a-car" },
  ],
  "word-motorbike": [
    { phrase: "rent-a-scooter" },
    { line: "core-park-the-motorbike" },
    { line: "core-motorbike-is-broken" },
  ],
  "word-home": [
    { line: "core-going-back-home" },
    { answer: "I stayed at home.", to: "what-did-you-do-yesterday" },
    { line: "core-friends-home" },
  ],
  "word-room": [
    { line: "core-free-room" },
    { line: "core-big-room" },
    { line: "core-going-back-to-room" },
  ],
  "word-do-live": [
    { answer: "I stayed at home.", to: "what-did-you-do-yesterday" },
    { phrase: "where-are-you-now" },
    { phrase: "live-here" },
  ],
  "word-restroom": [
    { phrase: "where-toilet" },
    { line: "core-is-there-a-restroom" },
    { line: "core-going-to-the-restroom" },
  ],
  "word-free-vacant": [
    { line: "core-free-room" },
    { line: "core-are-you-free" },
    { line: "core-not-free-today" },
  ],
  "word-rent": [
    { line: "core-renting-a-room" },
    { phrase: "rent-a-scooter" },
    { line: "core-rent-for-a-month" },
  ],
  "word-air-conditioner": [
    { line: "core-turn-on-air-con" },
    { line: "core-air-con-is-broken" },
    { line: "core-room-with-air-con" },
  ],
  "word-broken": [
    { line: "core-air-con-is-broken" },
    { line: "core-motorbike-is-broken" },
    { line: "core-broken-again" },
  ],
};
