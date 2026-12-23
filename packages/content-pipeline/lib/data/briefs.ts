import type { PackBriefs } from "../briefs.ts";

/**
 * The W4-5 thin slice: 49 phrases, the 15 free-drill prices of chapter 07 §3B plus the 95 baht the
 * Prices screens show, and 30 dishes.
 */
export const thinSliceBriefs: PackBriefs = {
  phrases: [
    {
      id: "less-spicy",
      situation: "Ordering a dish at a street food stall",
      intent:
        "Ask for the dish a bit less spicy, in the shortest polite form: start with the spice level, with no opening request word.",
      sentence: "statement",
    },
    {
      id: "pay-by-scan",
      situation: "Paying at a market stall",
      intent: "Ask whether you can pay by scanning a QR code.",
      sentence: "question",
    },
    {
      id: "pay-by-card",
      situation: "Paying at a cafe, restaurant or shop with a foreign Visa or Mastercard",
      intent: "Ask whether they take credit or debit cards.",
      sentence: "question",
    },
    {
      id: "card-minimum",
      situation:
        "Paying by card at a cafe or convenience store, where small amounts are often refused",
      intent: "Ask what the minimum amount for paying by card is.",
      sentence: "question",
    },
    {
      id: "pay-cash",
      situation: "At a shop or restaurant, after being asked how you want to pay",
      intent: "Say you will pay in cash.",
      sentence: "statement",
    },
    {
      id: "change-for-thousand",
      situation: "Paying at a street stall with a one-thousand-baht note from the ATM",
      intent: "Ask whether they have change for a thousand baht.",
      sentence: "question",
    },
    {
      id: "where-atm",
      situation: "On the street or in a shopping mall, needing cash",
      intent: "Ask where the ATM is.",
      sentence: "question",
    },
    {
      id: "split-bill",
      situation: "Finished eating with friends at a restaurant",
      intent: "Ask whether you can pay separately.",
      sentence: "question",
    },
    {
      id: "stop-here",
      situation: "In the back of a taxi, close to the destination",
      intent: "Ask the driver to pull over right here.",
      sentence: "statement",
    },
    {
      id: "how-much",
      situation: "Looking at something on a market stall",
      intent: "Ask how much this is.",
      sentence: "question",
    },
    {
      id: "takeaway",
      situation: "Ordering at a street food stall",
      intent: "Say you want the food to take away.",
      sentence: "statement",
    },
    {
      id: "bottle-of-water",
      situation: "At a small restaurant",
      intent: "Ask for one bottle of water.",
      sentence: "statement",
    },
    {
      id: "less-sweet",
      situation: "Ordering an iced coffee or tea",
      intent: "Ask for it less sweet.",
      sentence: "statement",
    },
    {
      id: "check-bill",
      situation: "Finished eating at a casual restaurant",
      intent: "Ask for the bill.",
      sentence: "statement",
    },
    {
      id: "delicious",
      situation: "Finished eating at a street food stall",
      intent: "Tell the cook the food was very good.",
      sentence: "statement",
    },
    {
      id: "no-bag",
      situation: "Paying at a convenience store",
      intent: "Say you do not need a bag.",
      sentence: "statement",
    },
    {
      id: "use-meter",
      situation: "Getting into a taxi",
      intent: "Ask whether the driver will use the meter.",
      sentence: "question",
    },
    {
      id: "turn-left-here",
      situation: "Directing a taxi or motorbike driver",
      intent: "Tell the driver to turn left up ahead.",
      sentence: "statement",
    },
    {
      id: "wait-a-moment",
      situation: "A delivery rider or driver is waiting for you",
      intent: "Ask them to wait a moment.",
      sentence: "statement",
    },
    {
      id: "aircon-not-cold",
      situation: "Talking to the condo office",
      intent: "Report that the air conditioner is not cold.",
      sentence: "statement",
    },
    {
      id: "laundry-ready",
      situation: "Picking up clothes at a laundry shop",
      intent: "Ask whether your laundry is ready yet.",
      sentence: "question",
    },
    {
      id: "leave-at-lobby",
      situation: "Messaging or calling a delivery rider",
      intent: "Tell them they can leave it at the lobby.",
      sentence: "statement",
    },
    {
      id: "wifi-password",
      situation: "In a cafe",
      intent: "Ask what the Wi-Fi password is.",
      sentence: "question",
    },
    {
      id: "speak-slowly",
      situation: "A local is speaking too fast for you",
      intent: "Ask them to speak slowly.",
      sentence: "statement",
    },
    {
      id: "dont-understand",
      situation: "A local said something you did not follow",
      intent: "Say you do not understand.",
      sentence: "statement",
    },
    {
      id: "where-toilet",
      situation: "In a restaurant or shopping mall",
      intent: "Ask where the toilet is.",
      sentence: "question",
    },
    {
      id: "take-photo",
      situation: "At a market or temple",
      intent: "Ask whether you can take a photo here.",
      sentence: "question",
    },
    {
      id: "learning-thai",
      situation: "Small talk with a vendor or neighbour",
      intent: "Say you are learning Thai.",
      sentence: "statement",
    },
    {
      id: "short-rest",
      situation: "Training at a Muay Thai gym, talking to the trainer",
      intent: "Ask the trainer whether you can rest for a moment.",
      sentence: "question",
    },
    {
      id: "go-lighter",
      situation: "Pad work or sparring at a Muay Thai gym",
      intent: "Ask your partner or trainer to go a bit lighter.",
      sentence: "statement",
    },
    {
      id: "see-you-tomorrow",
      situation: "Leaving the gym or a regular food stall",
      intent: "Say see you tomorrow.",
      sentence: "statement",
    },
    {
      id: "pay-together",
      situation:
        "Finished eating with friends at a restaurant, when the staff ask how you want to pay",
      intent: 'Say "Let\'s just pay it all together." One reply asks "QR scan or cash?"',
      sentence: "statement",
    },
    {
      id: "pay-with-qr",
      situation: "At a stall or shop, after the vendor asks whether you pay by QR scan or cash",
      intent: 'Answer "QR scan." in the shortest polite form: only the word for scanning.',
      sentence: "statement",
    },
    {
      id: "not-spicy",
      situation: "Ordering a dish at a street food stall",
      intent: 'Say "Not spicy, please." in the shortest polite form.',
      sentence: "statement",
    },
    {
      id: "no-chili",
      situation: "Ordering a dish at a street food stall",
      intent: 'Say "No chili, please." in the shortest polite form: leave the chilies out.',
      sentence: "statement",
    },
    {
      id: "order-holy-basil",
      situation: "Ordering a whole dish with changes, in one sentence, at a street food stall",
      intent:
        'Say "Holy basil stir-fry with minced pork, no chili, and a fried egg, please." as one order: the dish, then no chili, then add a fried egg, with no opening request word and no count.',
      sentence: "statement",
    },
    {
      id: "fried-egg",
      situation: "Ordering a rice dish at a street food stall",
      intent: 'Say "Add a fried egg, please." One reply says "We don\'t have any."',
      sentence: "statement",
    },
    {
      id: "medium-spicy",
      situation: "Ordering a dish at a street food stall, after being asked how spicy",
      intent: 'Say "Medium spicy, please." in the shortest polite form.',
      sentence: "statement",
    },
    {
      id: "no-sugar",
      situation: "Ordering an iced coffee or tea",
      intent: 'Say "No sugar, please."',
      sentence: "statement",
    },
    {
      id: "less-ice",
      situation: "Ordering an iced drink",
      intent: 'Say "Less ice, please."',
      sentence: "statement",
    },
    {
      id: "no-ice",
      situation: "Ordering a drink",
      intent: 'Say "No ice, please."',
      sentence: "statement",
    },
    {
      id: "no-coriander",
      situation: "Ordering noodles or soup at a street food stall",
      intent: 'Say "No coriander, please."',
      sentence: "statement",
    },
    {
      id: "go-harder",
      situation: "Pad work at a Muay Thai gym, talking to the trainer",
      intent:
        'Say "Harder, please." The replies are short trainer calls: one is "Kick again!", because a one-syllable call is too short to voice reliably.',
      sentence: "statement",
    },
    {
      id: "one-more-round",
      situation: "Pad work at a Muay Thai gym, talking to the trainer",
      intent:
        'Say "One more round!" The replies are short trainer calls: one asks "Tired?", the other says "Keep fighting!"',
      sentence: "statement",
    },
    {
      id: "admission-fee",
      situation: "At the ticket desk of a museum or national park",
      intent:
        'Ask "How much is the admission fee?" One reply says "The admission fee is 95 baht.", with the number in full.',
      sentence: "question",
    },
    {
      id: "coming-down",
      situation: "Messaging a delivery rider or driver waiting outside your condo",
      intent: 'Say "Coming down now, 5 minutes."',
      sentence: "statement",
    },
    {
      id: "aircon-technician",
      situation: "Messaging the condo office",
      intent: 'Say "The AC isn\'t cold; could you send a technician?"',
      sentence: "question",
    },
    {
      id: "rent-transferred",
      situation: "Messaging your landlord",
      intent: 'Say "I\'ve transferred the rent already."',
      sentence: "statement",
    },
    {
      id: "time-tomorrow",
      situation: "Messaging a technician or landlord to arrange a visit",
      intent: 'Ask "What time works tomorrow?"',
      sentence: "question",
    },
  ],
  prices: [
    {
      amount: 20,
      reading: "full",
      situation: "A vendor tells a customer the price of a bottle of water",
    },
    {
      amount: 40,
      reading: "full",
      situation: "A food vendor tells a customer the price of a dish",
    },
    {
      amount: 14,
      reading: "full",
      situation: "A shop assistant tells a customer the price of a small item",
    },
    {
      amount: 50,
      reading: "full",
      situation: "A food vendor tells a customer the price of noodles",
    },
    { amount: 15, reading: "full", situation: "A vendor tells a customer the price of a snack" },
    {
      amount: 60,
      reading: "full",
      situation: "A cafe worker tells a customer the price of an iced coffee",
    },
    {
      amount: 16,
      reading: "full",
      situation: "A shop assistant tells a customer the price of a small item",
    },
    { amount: 21, reading: "full", situation: "A cashier tells a customer the total" },
    {
      amount: 100,
      reading: "short",
      situation: "A market vendor tells a customer the price of a T-shirt",
    },
    { amount: 105, reading: "full", situation: "A cashier tells a customer the total" },
    {
      amount: 120,
      reading: "short",
      situation: "A restaurant worker tells a customer the total for the meal",
    },
    {
      amount: 150,
      reading: "full",
      situation: "A market vendor tells a customer the price of a bag",
    },
    {
      amount: 250,
      reading: "full",
      situation: "A massage shop worker tells a customer the price of an hour of foot massage",
    },
    {
      amount: 1200,
      reading: "short",
      situation: "A gym worker tells a customer the price of a private class",
    },
    {
      amount: 1500,
      reading: "short",
      situation: "A guesthouse worker tells a customer the price of a room for the night",
    },
    {
      amount: 95,
      reading: "full",
      situation: "A vendor tells a customer the price, with no words around the amount",
    },
  ],
  dishes: [
    {
      slug: "pad-kra-pao",
      name: "Pad kra pao",
      description: "minced pork stir-fried with holy basil, over rice",
    },
    { slug: "khao-soi", name: "Khao soi", description: "Northern curry noodle soup with chicken" },
    { slug: "som-tam", name: "Som tam", description: "Thai-style green papaya salad" },
    {
      slug: "pad-thai",
      name: "Pad Thai",
      description: "stir-fried rice noodles with fresh shrimp",
    },
    { slug: "tom-yum-goong", name: "Tom yum goong", description: "hot and sour shrimp soup" },
    {
      slug: "tom-kha-gai",
      name: "Tom kha gai",
      description: "chicken in coconut and galangal soup",
    },
    { slug: "green-curry", name: "Green curry", description: "green curry with chicken" },
    { slug: "massaman-curry", name: "Massaman curry", description: "massaman curry with chicken" },
    { slug: "panang-curry", name: "Panang curry", description: "panang curry with pork" },
    {
      slug: "khao-man-gai",
      name: "Khao man gai",
      description: "poached chicken on chicken-fat rice",
    },
    { slug: "khao-pad", name: "Khao pad", description: "fried rice with pork" },
    { slug: "khao-kha-moo", name: "Khao kha moo", description: "stewed pork leg on rice" },
    { slug: "moo-ping", name: "Moo ping", description: "grilled pork skewers, order five sticks" },
    { slug: "gai-yang", name: "Gai yang", description: "grilled chicken" },
    { slug: "larb-moo", name: "Larb moo", description: "spicy minced pork salad from Isan" },
    { slug: "nam-tok-moo", name: "Nam tok moo", description: "spicy grilled pork salad from Isan" },
    {
      slug: "pad-see-ew",
      name: "Pad see ew",
      description: "wide noodles stir-fried with dark soy sauce and pork",
    },
    { slug: "rad-na", name: "Rad na", description: "wide noodles in thick gravy with pork" },
    { slug: "boat-noodles", name: "Boat noodles", description: "boat noodle soup with pork" },
    {
      slug: "khao-mok-gai",
      name: "Khao mok gai",
      description: "Thai-Muslim yellow rice with chicken",
    },
    { slug: "khao-kai-jiao", name: "Khao kai jiao", description: "Thai omelette on rice" },
    {
      slug: "pad-pak-boong",
      name: "Pad pak boong",
      description: "stir-fried morning glory with garlic and chili",
    },
    {
      slug: "mango-sticky-rice",
      name: "Mango sticky rice",
      description: "sweet sticky rice with ripe mango",
    },
    { slug: "sticky-rice", name: "Sticky rice", description: "plain sticky rice, one portion" },
    { slug: "sai-krok-isan", name: "Sai krok Isan", description: "fermented Isan sausage" },
    { slug: "hoi-tod", name: "Hoi tod", description: "crispy mussel pancake" },
    { slug: "joke", name: "Joke", description: "rice porridge with minced pork" },
    {
      slug: "kana-moo-krob",
      name: "Kana moo krob",
      description: "Chinese kale stir-fried with crispy pork",
    },
    {
      slug: "tom-yum-noodles",
      name: "Tom yum noodles",
      description: "tom yum noodle soup with pork",
    },
    { slug: "thai-iced-tea", name: "Thai iced tea", description: "iced Thai milk tea, one glass" },
  ],
};
