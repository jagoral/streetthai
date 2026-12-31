import type { Asked } from "./listening-doubts.ts";

/**
 * When somebody says the phrase, for the native speaker, because the same Thai can be right in one moment
 * and wrong in another. The intent on the map is for the writer and gives the wanted words away. No Learner
 * reads these lines.
 */
export const nativeSituations: Readonly<Record<string, Asked>> = {
  hello: { en: "you meet anyone, at any time of day", th: "เจอใครก็ได้ เวลาไหนก็ได้" },
  "my-name-sam": { en: "you introduce yourself to a neighbour", th: "แนะนำตัวกับเพื่อนบ้าน" },
  "from-uk": { en: "a new neighbour asks where you are from", th: "เพื่อนบ้านใหม่ถามว่าเป็นคนที่ไหน" },
  "whats-your-name": {
    en: "you meet a new neighbour and want to know their name",
    th: "เพิ่งเจอเพื่อนบ้านใหม่และอยากรู้ชื่อ",
  },
  "and-you": {
    en: "somebody you just met asked you something, and you ask them the same",
    th: "คนที่เพิ่งรู้จักถามเรา แล้วเราถามเขากลับเรื่องเดียวกัน",
  },
  "thank-you": {
    en: "you have just paid at a food stall, or somebody helped you",
    th: "เพิ่งจ่ายเงินที่ร้านอาหาร หรือมีคนช่วยเรา",
  },
  sorry: {
    en: "you bump into somebody, or want to get past",
    th: "เดินชนคนอื่นเบา ๆ หรืออยากขอผ่านทาง",
  },
  "dont-understand": {
    en: "somebody speaks Thai to you and you can't follow",
    th: "มีคนพูดไทยด้วยแต่เราฟังไม่ออก",
  },
  "speak-slowly": { en: "somebody speaks Thai too fast for you", th: "มีคนพูดไทยเร็วเกินไปสำหรับเรา" },
  "say-that-again": { en: "you want somebody to repeat what they said", th: "อยากให้คนที่คุยด้วยพูดซ้ำ" },
  "how-do-you-say": {
    en: "you know a word in English and ask for the Thai one",
    th: "รู้คำภาษาอังกฤษแล้วอยากรู้คำไทย",
  },
  "how-much": {
    en: "you hold or point at something at a market stall",
    th: "หยิบหรือชี้ของที่แผงในตลาด",
  },
  "have-this-one": {
    en: "you point at a picture or a tray to order food",
    th: "ชี้รูปหรือถาดอาหารเพื่อสั่ง",
  },
  "no-thank-you": {
    en: "you kindly turn down an offer, such as from a street seller, or more food",
    th: "ปฏิเสธอย่างสุภาพเมื่อมีคนเสนอขายของหรือชวนกินเพิ่ม",
  },
  "yes-please": {
    en: "a food seller offers you something, such as ice, and you want it",
    th: "แม่ค้าถามว่าจะรับอะไรเพิ่มไหม เช่น น้ำแข็ง แล้วเราอยากได้",
  },
  "bottle-of-water": {
    en: "you order a drink at a small restaurant",
    th: "สั่งเครื่องดื่มที่ร้านอาหารเล็ก ๆ",
  },
  "check-bill": { en: "you have finished eating and want to pay", th: "กินเสร็จแล้วและอยากจ่ายเงิน" },
  "it-isnt": {
    en: "somebody has something wrong, such as your order or a place",
    th: "มีคนเข้าใจผิด เช่น เรื่องอาหารที่สั่งหรือสถานที่",
  },
  "speak-a-little-thai": { en: "somebody asks if you speak Thai", th: "มีคนถามว่าพูดไทยได้หรือเปล่า" },
  "im-off-see-you": { en: "you leave before the others", th: "ขอตัวกลับก่อนคนอื่น" },
  "where-from": {
    en: "you ask somebody you just met about their country or province",
    th: "ถามคนที่เพิ่งรู้จักเรื่องประเทศหรือจังหวัดของเขา",
  },
  "live-here": {
    en: "somebody thinks you are a tourist, but this is your home",
    th: "มีคนคิดว่าเราเป็นนักท่องเที่ยว แต่จริง ๆ บ้านเราอยู่แถวนี้",
  },
  "on-holiday": { en: "somebody asks why you are in Thailand", th: "มีคนถามว่ามาเมืองไทยทำไม" },
  "three-days": { en: "somebody asks how many days you have been here", th: "มีคนถามว่ามากี่วันแล้ว" },
  "nice-to-meet-you": {
    en: "you and somebody new have just told each other your names",
    th: "เพิ่งแนะนำชื่อกันเสร็จ",
  },
  "hows-it-going": {
    en: "you meet a friend and ask how they are, casually",
    th: "เจอเพื่อนแล้วทักถามสารทุกข์สุขดิบแบบกันเอง",
  },
  "im-good": { en: "a friend asks how you are", th: "เพื่อนถามว่าช่วงนี้เป็นอย่างไร" },
  "do-you-like-thailand": {
    en: "somebody makes small talk with a visitor",
    th: "ชวนชาวต่างชาติที่มาเที่ยวคุย",
  },
  "yes-i-like-it": { en: "somebody asks if you like Thailand", th: "มีคนถามว่าชอบเมืองไทยหรือเปล่า" },
  "what-do-you-do": {
    en: "you ask somebody you just met about their job",
    th: "ถามเรื่องอาชีพของคนที่เพิ่งรู้จัก",
  },
  "eaten-yet": {
    en: "you greet somebody you know; it is a hello, not an invitation",
    th: "ทักทายคนรู้จัก ไม่ได้ชวนไปกินด้วย",
  },
  "eaten-already": {
    en: "somebody greets you by asking if you have eaten",
    th: "มีคนทักว่ากินข้าวหรือยัง แล้วเรากินมาแล้ว",
  },
  "not-yet-hungry": {
    en: "somebody greets you by asking if you have eaten, and you haven't",
    th: "มีคนทักว่ากินข้าวหรือยัง แต่เรายังไม่ได้กิน",
  },
  "so-hot-today": {
    en: "you make small talk with a neighbour about the weather",
    th: "ชวนเพื่อนบ้านคุยเรื่องอากาศ",
  },
  "table-for-two": {
    en: "you arrive at a restaurant with one other person",
    th: "เข้าร้านอาหารกับอีกคนหนึ่ง",
  },
  delicious: {
    en: "you have finished eating and praise the food to the cook",
    th: "กินเสร็จแล้วชมคนทำอาหาร",
  },
  "where-toilet": {
    en: "you look for the restroom in a restaurant or a mall",
    th: "หาห้องน้ำในร้านอาหารหรือห้าง",
  },
  "work-online": {
    en: "somebody asks about your job, and you work on a laptop from anywhere",
    th: "มีคนถามเรื่องงาน และเราทำงานผ่านอินเทอร์เน็ต",
  },
  "im-a-teacher": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "work-at-a-company": {
    en: "somebody asks what you do, and you have an office job",
    th: "มีคนถามว่าทำอาชีพอะไร และเราเป็นพนักงานออฟฟิศ",
  },
  studying: {
    en: "somebody asks what you do, and you are a student",
    th: "มีคนถามว่าทำอาชีพอะไร และเรายังเป็นนักศึกษา",
  },
  retired: {
    en: "somebody asks what you do, and you stopped working because of your age",
    th: "มีคนถามว่าทำอาชีพอะไร และเราหยุดทำงานตามวัยแล้ว",
  },
  "sorry-what": { en: "you did not hear what somebody said", th: "ได้ยินไม่ชัดว่าเขาพูดอะไร" },
  "dont-know": {
    en: "somebody asks you something and you don't have the answer",
    th: "มีคนถามแต่เราตอบไม่ได้",
  },
  "learning-thai": {
    en: "you explain to a neighbour or a seller why your Thai is still simple",
    th: "บอกเพื่อนบ้านหรือแม่ค้าว่าทำไมภาษาไทยเรายังไม่คล่อง",
  },
  "thank-you-so-much": {
    en: "somebody helps you a lot or gives you a small present",
    th: "มีคนช่วยเรามากหรือให้ของเล็ก ๆ น้อย ๆ",
  },
  "eat-here": {
    en: "the seller asks if you eat here or take the food away",
    th: "แม่ค้าถามว่าทานนี่หรือห่อกลับ",
  },
  "not-spicy": { en: "you order a dish at a food stall", th: "สั่งอาหารที่ร้านข้างทาง" },
  "no-chili": {
    en: "you order a dish and want the chilies left out",
    th: "สั่งอาหารและไม่อยากให้มีพริกเลย",
  },
  "less-sweet": { en: "you order an iced coffee or tea", th: "สั่งกาแฟเย็นหรือชาเย็น" },
  takeaway: {
    en: "you order at a food stall and won't eat there",
    th: "สั่งอาหารที่ร้านข้างทางแต่จะไม่นั่งกินที่ร้าน",
  },
  "no-bag": {
    en: "you pay at a 7-Eleven and can carry the things yourself",
    th: "จ่ายเงินที่เซเว่นและถือของเองได้",
  },
  "can-i-pay-by-card": {
    en: "you stand at the till with a bank card in your hand",
    th: "ยืนที่แคชเชียร์พร้อมบัตรเครดิตในมือ",
  },
  "pay-cash": { en: "the staff ask how you want to pay", th: "พนักงานถามว่าจะจ่ายแบบไหน" },
  "to-this-place": { en: "you show a driver the place on your phone", th: "เปิดแผนที่ในมือถือให้คนขับดู" },
  "stop-here": { en: "you sit in a taxi and are almost there", th: "นั่งแท็กซี่ใกล้ถึงที่หมายแล้ว" },
  "where-off-to": {
    en: "you greet somebody you know who is on the way somewhere",
    th: "ทักคนรู้จักที่กำลังเดินผ่าน",
  },
  "out-for-walk": {
    en: "somebody greets you by asking where you are going",
    th: "มีคนทักว่าไปไหน และเราไม่ได้มีธุระอะไร",
  },
  "im-lost": { en: "you can't find the way and tell a stranger", th: "หาทางไม่เจอและบอกคนแถวนั้น" },
  "help-me": {
    en: "you are in real danger and call out to people nearby",
    th: "ตกอยู่ในอันตรายจริง ๆ และตะโกนบอกคนรอบข้าง",
  },
  "call-an-ambulance": {
    en: "somebody is badly hurt and you ask a passer-by to phone",
    th: "มีคนบาดเจ็บหนักและขอให้คนแถวนั้นโทรให้",
  },
  "to-hospital": {
    en: "you need a hospital now and ask a driver",
    th: "ต้องไปหาหมอด่วนและบอกคนขับรถ",
  },
  "call-the-police": {
    en: "something serious happened and you ask a passer-by to phone",
    th: "เกิดเรื่องร้ายแรงและขอให้คนแถวนั้นโทรแจ้ง",
  },
  "didnt-mean-to": {
    en: "you said sorry, for example for stepping on a foot, and explain it was an accident",
    th: "ขอโทษไปแล้ว เช่น เหยียบเท้าเพื่อน และอธิบายว่าเป็นอุบัติเหตุ",
  },
  "up-to-you": {
    en: "a friend asks you to choose, and you are happy with anything",
    th: "เพื่อนให้เราเลือก แต่เราอะไรก็ได้",
  },
  "how-long-here": {
    en: "you ask another newcomer about their time here so far",
    th: "ถามคนที่มาจากที่อื่นเหมือนกันว่ามาได้นานเท่าไรแล้ว",
  },
  "here-a-week": { en: "somebody asks how long you have been here", th: "มีคนถามว่ามานานเท่าไรแล้ว" },
  "how-long-staying": {
    en: "you ask another traveller how much longer they will be here",
    th: "ถามนักท่องเที่ยวอีกคนว่าจะอยู่ต่ออีกนานเท่าไร",
  },
  "staying-another-month": {
    en: "somebody asks how much longer you will be here",
    th: "มีคนถามว่าจะอยู่ต่อถึงเมื่อไร",
  },
  "where-do-you-live": {
    en: "you ask a new friend which part of town they live in",
    th: "ถามเพื่อนใหม่ว่าบ้านอยู่ย่านไหน",
  },
  "live-near-here": {
    en: "somebody asks where you live, and you don't want to give the address",
    th: "มีคนถามว่าพักที่ไหน แต่ไม่อยากบอกที่อยู่ละเอียด",
  },
  "came-for-the-food": {
    en: "somebody asks why you came to Thailand",
    th: "มีคนถามว่าทำไมถึงมาเมืองไทย",
  },
  "what-to-call-you": {
    en: "you ask a new friend, maybe older than you, which name to use",
    th: "ถามเพื่อนใหม่ที่อาจอายุมากกว่าว่าควรใช้ชื่อไหน",
  },
  "came-alone": { en: "somebody asks who you are travelling with", th: "มีคนถามว่ามาเที่ยวกับใคร" },
  "came-with-partner": {
    en: "somebody asks who you came with; it fits married and unmarried couples",
    th: "มีคนถามว่ามากับใคร ใช้ได้ทั้งคู่ที่แต่งงานแล้วและยังไม่แต่ง",
  },
  "not-married-yet": { en: "somebody asks if you are married", th: "มีคนถามว่ามีครอบครัวหรือยัง" },
  "younger-brother": {
    en: "somebody asks about your brothers and sisters",
    th: "มีคนถามว่ามีพี่น้องไหม",
  },
  "im-thirty": { en: "somebody asks how old you are", th: "มีคนถามว่าอายุเท่าไร" },
  "not-that-good-yet": { en: "somebody praises your Thai", th: "มีคนชมว่าพูดไทยเก่ง" },
  "difficult-but-fun": {
    en: "somebody asks if Thai is hard to learn",
    th: "มีคนถามว่าภาษาไทยเรียนยากหรือเปล่า",
  },
  "said-that-right": {
    en: "you try some Thai and ask a friendly person to check it",
    th: "ลองพูดไทยแล้วอยากให้คนที่คุยด้วยช่วยเช็ก",
  },
  "like-thailand": {
    en: "you tell somebody how you feel about the country",
    th: "เล่าให้คนอื่นฟังว่ารู้สึกอย่างไรกับประเทศนี้",
  },
  "dont-eat-meat": {
    en: "you tell a food seller or friends, before you order, what you avoid",
    th: "บอกแม่ค้าหรือเพื่อนก่อนสั่งว่าไม่กินเนื้อของสัตว์ทุกชนิด",
  },
  "dont-eat-pork": { en: "you tell a food seller before you order", th: "บอกแม่ค้าก่อนสั่งอาหาร" },
  "dont-eat-beef": { en: "you tell a food seller before you order", th: "บอกแม่ค้าก่อนสั่งอาหาร" },
  vegetarian: {
    en: "friends choose a place to eat and ask what you can eat",
    th: "เพื่อนกำลังเลือกร้านและถามว่ากินอะไรได้บ้าง",
  },
  "eat-jee": {
    en: "you tell a food seller that you follow the strict Thai vegan diet, also without garlic",
    th: "บอกแม่ค้าว่าไม่กินเนื้อสัตว์และผักกลิ่นฉุน",
  },
  "menu-please": { en: "you have just sat down in a restaurant", th: "เพิ่งนั่งลงในร้านอาหาร" },
  "can-i-order": { en: "you know what you want and call the staff", th: "เลือกได้แล้วและเรียกพนักงาน" },
  "whats-good": {
    en: "you ask the seller what the place is known for",
    th: "ถามแม่ค้าว่าเมนูเด็ดของร้านคืออะไร",
  },
  "want-to-try-this": { en: "you point at a dish you don't know", th: "ชี้อาหารที่ยังไม่รู้จัก" },
  "one-pad-thai": { en: "you order at a food stall", th: "สั่งอาหารที่ร้านข้างทาง" },
  "less-oil": { en: "you order a stir-fry or fried rice", th: "สั่งผัดหรือข้าวผัด" },
  "more-vegetables": {
    en: "you order noodles and like greens; you don't mean a paid extra",
    th: "สั่งก๋วยเตี๋ยวและชอบผัก ไม่ได้หมายถึงเพิ่มแบบคิดเงิน",
  },
  "less-spicy": {
    en: "you order a dish and want some heat, but not much",
    th: "สั่งอาหารและอยากให้มีรสเผ็ดแค่นิดเดียว",
  },
  "can-eat-spicy": {
    en: "the cook worries that the food is too hot for a foreigner",
    th: "คนขายกลัวว่าชาวต่างชาติจะกินรสจัดไม่ไหว",
  },
  "fried-egg": {
    en: "you order a rice dish and want an egg on top",
    th: "สั่งข้าวราดและอยากได้ไข่โปะด้วย",
  },
  "no-coriander": {
    en: "you order noodles or soup and don't like this herb",
    th: "สั่งก๋วยเตี๋ยวหรือต้มจืดและไม่ชอบผักชนิดนี้",
  },
  "holy-basil-and-egg": { en: "you order lunch at a food stall", th: "สั่งอาหารกลางวันที่ร้านตามสั่ง" },
  "order-holy-basil": {
    en: "you order a dish with your changes, all in one go",
    th: "สั่งอาหารพร้อมบอกว่าไม่เอาอะไรและเพิ่มอะไรในครั้งเดียว",
  },
  "thats-all": {
    en: "you have ordered, and the seller asks if you want anything else",
    th: "สั่งครบแล้วและแม่ค้าถามว่ารับอะไรเพิ่มไหม",
  },
  "iced-coffee": { en: "you order at a drinks stall", th: "สั่งที่ร้านน้ำ" },
  "no-sugar": { en: "you order an iced coffee or tea", th: "สั่งกาแฟเย็นหรือชาเย็น" },
  "less-ice": { en: "you order an iced drink", th: "สั่งเครื่องดื่มเย็น" },
  "one-more-please": {
    en: "your glass is empty and you want the same drink again",
    th: "ดื่มหมดแก้วแล้วและอยากได้เพิ่ม",
  },
  "same-again": {
    en: "you want what you had before: another round, or your usual dish",
    th: "อยากได้เมนูเดิมที่เคยสั่ง",
  },
  "food-not-here": {
    en: "you have waited long and politely remind the staff",
    th: "รอนานแล้วและเตือนพนักงานอย่างสุภาพ",
  },
  "too-spicy": {
    en: "the dish is hotter than you like, and you say so kindly",
    th: "อาหารรสจัดกว่าที่ชอบและบอกอย่างนุ่มนวล",
  },
  "not-my-order": { en: "the staff bring you a wrong dish", th: "พนักงานเอาอาหารมาผิด" },
  "didnt-order-this": {
    en: "the staff bring you a wrong dish, and you say so extra softly",
    th: "พนักงานเอาอาหารมาผิดและอยากบอกอย่างสุภาพเป็นพิเศษ",
  },
  "just-looking": {
    en: "a seller comes up to you, but you don't want to buy yet",
    th: "คนขายเข้ามาถามแต่ยังไม่คิดจะซื้อ",
  },
  "have-a-look": { en: "you point at something behind the counter", th: "ชี้ของที่อยู่หลังเคาน์เตอร์" },
  "see-that-one": {
    en: "you point at something on a high shelf, away from you both",
    th: "ชี้ของบนชั้นสูงที่อยู่ไกลออกไป",
  },
  "bit-expensive": {
    en: "you hear a price at the market and gently start to bargain",
    th: "ได้ยินราคาที่ตลาดแล้วเริ่มต่ออย่างนุ่มนวล",
  },
  "lower-the-price": { en: "you bargain at a market, with a smile", th: "ต่อราคาที่ตลาดด้วยรอยยิ้ม" },
  "take-two": {
    en: "you hold something at the market and want to buy it twice",
    th: "ถือของที่ตลาดและจะซื้อมากกว่าหนึ่งชิ้น",
  },
  "have-sunscreen": { en: "you ask in a shop", th: "ถามพนักงานในร้านสะดวกซื้อ" },
  "heat-it-up": {
    en: "you buy a toastie at a 7-Eleven, and the staff ask if they should warm it",
    th: "ซื้อแซนด์วิชที่เซเว่นและพนักงานถามว่าเวฟไหม",
  },
  "pay-by-scan": {
    en: "you pay at a market stall and hold up your phone",
    th: "จะจ่ายเงินที่แผงในตลาดด้วยมือถือ",
  },
  "paid-already": { en: "the staff ask you to pay a second time", th: "พนักงานเรียกเก็บเงินซ้ำ" },
  "receipt-please": { en: "you have just paid in a shop", th: "เพิ่งจ่ายเงินที่ร้าน" },
  "where-atm": {
    en: "you need cash and ask somebody on the street",
    th: "ต้องการเงินสดและถามคนแถวนั้น",
  },
  "change-for-thousand": {
    en: "you hold up a big note at a small stall",
    th: "ยื่นแบงก์ใหญ่ที่ร้านเล็ก ๆ",
  },
  "write-it-down": {
    en: "you did not understand a price or an address, and hand over your phone or paper",
    th: "ฟังราคาหรือที่อยู่ไม่ทันแล้วยื่นมือถือหรือกระดาษให้",
  },
  "pay-by-card": {
    en: "you ask at a cafe or a shop before you pay",
    th: "ถามที่คาเฟ่หรือร้านค้าก่อนจ่ายเงิน",
  },
  "bill-in-a-restaurant": {
    en: "you ask a waiter for the bill in a nicer restaurant",
    th: "เรียกพนักงานเก็บเงินในร้านอาหารที่ค่อนข้างดี",
  },
  "split-bill": {
    en: "you ate with friends, and each wants to pay for their own food",
    th: "กินกับเพื่อนและแต่ละคนอยากออกของตัวเอง",
  },
  "pay-together": {
    en: "you ate with friends, and the staff ask how you want to pay",
    th: "กินกับเพื่อนและพนักงานถามว่าจ่ายแบบไหน",
  },
  "speak-english": {
    en: "your Thai is not enough, and you ask a stranger",
    th: "ภาษาไทยไม่พอและถามคนที่ไม่รู้จัก",
  },
  "how-to-get-there": { en: "you ask a stranger the way", th: "ถามทางคนที่ไม่รู้จัก" },
  "show-me-on-the-map": {
    en: "the spoken directions were too fast, and you hold out the map on your phone",
    th: "ฟังคำบอกทางไม่ทันแล้วยื่นแผนที่ในมือถือให้",
  },
  "is-it-far": {
    en: "somebody told you the way, and you think about walking",
    th: "มีคนบอกทางแล้วและกำลังคิดว่าจะเดินดีหรือเปล่า",
  },
  "how-long-to-get-there": { en: "you ask about a trip", th: "ถามเรื่องการเดินทางว่านานไหม" },
  "going-to-old-town": {
    en: "you ask the driver of a bus or shared truck before you get on",
    th: "ถามคนขับรถเมล์หรือสองแถวก่อนขึ้น",
  },
  "how-much-to-this-place": {
    en: "you show a tuk-tuk driver the place on your phone before you get in",
    th: "เปิดแผนที่ให้คนขับตุ๊กตุ๊กดูก่อนขึ้นรถ",
  },
  "use-meter": { en: "you are getting into a taxi", th: "กำลังจะขึ้นแท็กซี่" },
  "go-straight": { en: "you tell the taxi driver the way", th: "บอกทางคนขับแท็กซี่" },
  "turn-left-here": { en: "you tell the taxi driver the way", th: "บอกทางคนขับแท็กซี่" },
  "turn-left-up-ahead": {
    en: "you tell the taxi driver early, so that they can change lanes",
    th: "บอกคนขับแท็กซี่ล่วงหน้าให้เปลี่ยนเลนทัน",
  },
  "turn-right-ahead": { en: "you tell the taxi driver the way", th: "บอกทางคนขับแท็กซี่" },
  "drive-slower": {
    en: "the driver goes too fast, and you ask kindly",
    th: "คนขับขับเร็วเกินไปและอยากบอกอย่างสุภาพ",
  },
  "rent-a-scooter": { en: "you walk into a rental shop", th: "เดินเข้าร้านเช่ารถ" },
  "how-much-per-day": {
    en: "you ask the price at a scooter rental shop",
    th: "ถามราคาที่ร้านเช่ามอเตอร์ไซค์",
  },
  "for-three-days": {
    en: "the rental shop asks how many days you want the scooter",
    th: "ร้านเช่ารถถามว่าจะเช่ากี่วัน",
  },
  "have-a-helmet": { en: "you rent a scooter", th: "กำลังเช่ามอเตอร์ไซค์" },
  "brakes-not-right": {
    en: "you try a rental scooter and tell the shop before you ride off",
    th: "ลองมอเตอร์ไซค์เช่าแล้วบอกร้านก่อนขี่ออกไป",
  },
  "fill-it-up": {
    en: "you stop at a petrol station, and the staff fill the tank for you",
    th: "แวะปั๊มและพนักงานเติมให้",
  },
  "what-do-you-think": {
    en: "you ask a friend for an opinion on a film, a plan or a choice",
    th: "ถามความเห็นเพื่อนเรื่องหนัง แผน หรือสิ่งที่จะเลือก",
  },
  why: {
    en: "a friend says something, and you gently ask for the reason",
    th: "เพื่อนพูดอะไรบางอย่างแล้วเราถามเหตุผลแบบนุ่มนวล",
  },
  "because-its-fun": { en: "a friend asks why you like something", th: "เพื่อนถามว่าทำไมถึงชอบ" },
  "think-so-too": {
    en: "a friend gives an opinion and you agree",
    th: "เพื่อนออกความเห็นแล้วเราเห็นด้วย",
  },
  "dont-think-so": {
    en: "a friend gives an opinion and you gently disagree",
    th: "เพื่อนออกความเห็นแล้วเราไม่เห็นด้วย แต่บอกอย่างนุ่มนวล",
  },
  maybe: {
    en: "a friend asks if you will do something, and you have not decided",
    th: "เพื่อนถามว่าจะทำไหม แต่ยังไม่ได้ตัดสินใจ",
  },
  "not-sure": {
    en: "a friend asks you something, and you don't know for certain",
    th: "เพื่อนถามแล้วเราไม่รู้แน่ชัด",
  },
  "its-good": {
    en: "a friend asks what you think of a film, a place or an idea; not for food",
    th: "เพื่อนถามความเห็นเรื่องหนัง สถานที่ หรือไอเดีย ไม่ใช่เรื่องอาหาร",
  },
  "not-very-good": {
    en: "a friend asks about a film, and you didn't like it much",
    th: "เพื่อนถามเรื่องหนังที่เราไม่ค่อยประทับใจ",
  },
  "its-easy": {
    en: "you talk with a friend about a game or a new word",
    th: "คุยกับเพื่อนเรื่องเกมหรือคำใหม่ที่ทำได้สบาย",
  },
  "its-difficult": {
    en: "you talk with a friend about something hard, such as reading Thai",
    th: "คุยกับเพื่อนเรื่องที่ทำแล้วลำบาก เช่น การอ่านภาษาไทย",
  },
  "not-the-same": {
    en: "two things look or sound alike, but there is a difference",
    th: "ของสองอย่างหรือคำสองคำดูคล้ายกัน แต่จริง ๆ ต่างกัน",
  },
  "which-do-you-like": {
    en: "you and a friend look at things and one must be chosen",
    th: "ดูของกับเพื่อนและให้เพื่อนเลือก",
  },
  "what-does-this-mean": {
    en: "you point at a word on a sign or a phone",
    th: "ชี้คำบนป้ายหรือในมือถือ",
  },
  "do-you-understand": {
    en: "you said something in Thai and check that your friend followed",
    th: "พูดไทยแล้วอยากรู้ว่าเพื่อนตามทันไหม",
  },
  "i-understand": {
    en: "somebody has explained something, and now it is clear",
    th: "มีคนอธิบายแล้วเราเพิ่งเข้าใจ",
  },
  "i-remember": { en: "a word or a face comes back to you", th: "นึกคำหรือหน้าคนขึ้นมาได้" },
  "ive-forgotten": {
    en: "a friend asks for a word that you knew before",
    th: "เพื่อนถามคำที่เคยรู้แต่นึกไม่ออก",
  },
  "can-you-do-it": {
    en: "you ask if a friend is able to do something, such as open a jar",
    th: "ถามเพื่อนว่ามีความสามารถทำได้หรือเปล่า เช่น เปิดฝาขวด",
  },
  "let-me-think": {
    en: "a friend asks something, and you need some time to answer",
    th: "เพื่อนถามแล้วเราต้องใช้เวลานิดหนึ่งก่อนตอบ",
  },
  "i-cant": {
    en: "a friend asks you to do something, and you are not able to",
    th: "เพื่อนให้ทำบางอย่างแต่เราไม่มีความสามารถพอ",
  },
  "just-joking": { en: "a friend takes your joke seriously", th: "เพื่อนเข้าใจว่าเราพูดจริงจัง" },
  "weather-today": { en: "you ask a friend before going out", th: "ถามเพื่อนก่อนออกจากบ้าน" },
  "very-sunny": { en: "you talk about the weather outside", th: "คุยเรื่องอากาศข้างนอก" },
  "very-windy": { en: "you talk about the weather outside", th: "คุยเรื่องอากาศข้างนอก" },
  "hotter-than-yesterday": {
    en: "you talk with a friend about today's weather",
    th: "คุยกับเพื่อนเรื่องอากาศวันนี้",
  },
  "rain-today": { en: "you ask a friend before going out", th: "ถามเพื่อนก่อนออกจากบ้าน" },
  "going-to-rain": { en: "you see dark clouds and warn a friend", th: "เห็นเมฆดำแล้วเตือนเพื่อน" },
  "have-an-umbrella": { en: "you ask a friend, or in a shop", th: "ถามเพื่อนหรือถามในร้าน" },
  "not-going-if-it-rains": {
    en: "you talk about tomorrow's plan with a friend",
    th: "คุยเรื่องแผนพรุ่งนี้กับเพื่อน",
  },
  "its-raining": { en: "you look outside and tell a friend", th: "มองออกไปข้างนอกแล้วบอกเพื่อน" },
  "wait-until-rain-stops": { en: "you and a friend stand under a roof", th: "หลบอยู่ใต้หลังคากับเพื่อน" },
  "rain-has-stopped": {
    en: "you look outside, and now you can go",
    th: "มองออกไปข้างนอกและตอนนี้ออกไปได้แล้ว",
  },
  "nice-and-cool": { en: "you enjoy a pleasant day", th: "วันที่อากาศดีและรู้สึกสบาย" },
  "like-rainy-season": {
    en: "a friend asks which time of the year you like",
    th: "เพื่อนถามว่าชอบช่วงไหนของปี",
  },
  "what-do-you-like-doing": {
    en: "you ask a new friend about their free time",
    th: "ถามเพื่อนใหม่เรื่องเวลาว่าง",
  },
  "like-cooking": { en: "a new friend asks about your free time", th: "เพื่อนใหม่ถามเรื่องเวลาว่าง" },
  "learn-to-cook": {
    en: "you tell a new friend what you want to do in Thailand",
    th: "เล่าให้เพื่อนใหม่ฟังว่าอยากทำอะไรในเมืองไทย",
  },
  "like-music": { en: "a new friend asks about your free time", th: "เพื่อนใหม่ถามเรื่องเวลาว่าง" },
  "dont-like-running": { en: "a new friend asks about sport", th: "เพื่อนใหม่ถามเรื่องออกกำลังกาย" },
  "do-you-like-films": {
    en: "you ask a new friend about their free time",
    th: "ถามเพื่อนใหม่เรื่องเวลาว่าง",
  },
  "like-it-a-lot": {
    en: "a new friend asks if you like something, and you really do",
    th: "เพื่อนใหม่ถามว่าชอบไหม และเราชอบจริง ๆ",
  },
  "ever-been-to-chiang-mai": {
    en: "you talk with a new friend about travel",
    th: "คุยกับเพื่อนใหม่เรื่องเที่ยว",
  },
  "yes-i-have": {
    en: "somebody asks if you have ever done something",
    th: "มีคนถามถึงประสบการณ์ และเราทำมาแล้ว",
  },
  "never-been": {
    en: "somebody asks if you have ever done something",
    th: "มีคนถามถึงประสบการณ์ แต่เรายังไม่ได้ทำ",
  },
  "id-like-to-go": { en: "a new friend tells you about a place", th: "เพื่อนใหม่เล่าถึงสถานที่หนึ่ง" },
  "is-it-fun": {
    en: "a new friend tells you about a place or an activity",
    th: "เพื่อนใหม่เล่าถึงสถานที่หรือกิจกรรม",
  },
  "at-the-weekend": {
    en: "you ask a new friend about their habits, not about a plan for this week",
    th: "ถามเพื่อนใหม่ว่าปกติทำอะไรในวันหยุด ไม่ได้ถามแผนอาทิตย์นี้",
  },
  "what-kind-of-music": { en: "a new friend says that they like music", th: "เพื่อนใหม่บอกว่าชอบเพลง" },
  "play-any-sports": {
    en: "you ask a new friend about their free time",
    th: "ถามเพื่อนใหม่เรื่องเวลาว่าง",
  },
  "finish-work-when": {
    en: "you ask a new friend about their working day",
    th: "ถามเพื่อนใหม่เรื่องเวลาทำงาน",
  },
  "im-happy": { en: "you hear good news", th: "ได้ยินข่าวดี" },
  "im-bored": { en: "you have nothing to do and tell a friend", th: "ไม่มีอะไรทำและบอกเพื่อน" },
  "im-sleepy": {
    en: "you can hardly keep your eyes open and tell a friend",
    th: "ตาจะปิดแล้วและบอกเพื่อน",
  },
  "a-little-sad": { en: "a friend asks how you feel", th: "เพื่อนถามว่ารู้สึกอย่างไร" },
  "are-you-tired": { en: "you see a friend after a long day", th: "เจอเพื่อนหลังจากวันที่ยาวนาน" },
  "tired-so-going-home": {
    en: "you are out with friends in the evening and leave first",
    th: "อยู่กับเพื่อนตอนเย็นและขอตัวก่อน",
  },
  "is-it-sweet": { en: "you point at fruit on a stall", th: "ชี้ผลไม้ที่แผง" },
  "try-a-piece": { en: "you want to taste the fruit before you buy", th: "อยากรู้รสผลไม้ก่อนซื้อ" },
  "want-to-try-some": {
    en: "you are eating something and offer a friend some",
    th: "กำลังกินอยู่และแบ่งให้เพื่อน",
  },
  "never-eaten-durian": { en: "a fruit seller offers you some", th: "คนขายผลไม้ชวนกิน" },
  "like-mango-best": {
    en: "a fruit seller asks what your favourite is",
    th: "คนขายถามว่าผลไม้ที่โปรดคืออะไร",
  },
  "price-per-kilo": { en: "you ask at a fruit stall", th: "ถามที่แผงผลไม้" },
  "pick-them-myself": {
    en: "you want to choose the fruit with your own hands",
    th: "อยากหยิบผลไม้ด้วยมือตัวเอง",
  },
  "kilo-of-mangoes": { en: "you buy at a fruit stall", th: "ซื้อที่แผงผลไม้" },
  "ripe-for-today": {
    en: "a fruit seller chooses for you, and you want ripe ones",
    th: "คนขายกำลังเลือกให้และเราอยากได้ลูกที่สุกแล้ว",
  },
  "cut-it-for-me": {
    en: "you have bought fruit and want the skin off",
    th: "ซื้อผลไม้แล้วและอยากให้เอาเปลือกออก",
  },
  "cut-it-up": {
    en: "you have bought fruit and want pieces to eat right away",
    th: "ซื้อผลไม้แล้วและอยากได้เป็นชิ้นพร้อมกิน",
  },
  "watermelon-shake": { en: "you order at a fruit shake stall", th: "สั่งที่ร้านน้ำปั่น" },
  "which-looks-better": {
    en: "you hold up two things and ask a friend",
    th: "ยกของสองชิ้นให้เพื่อนช่วยเลือก",
  },
  "dont-like-this-colour": {
    en: "a friend shows you something in a shop",
    th: "เพื่อนหยิบของในร้านให้ดู",
  },
  "like-the-blue-one": {
    en: "a friend asks which one you like; you are not buying yet",
    th: "เพื่อนถามว่าชอบอันไหน ยังไม่ได้จะซื้อ",
  },
  "other-colours": {
    en: "you like something in a shop, but not its colour",
    th: "ชอบของในร้านแต่ไม่ถูกใจสี",
  },
  "have-it-in-black": {
    en: "you like something in a shop and ask for one colour",
    th: "ชอบของในร้านและถามหาสีที่อยากได้",
  },
  "try-it-on": { en: "you hold some clothes in a shop", th: "ถือเสื้อผ้าอยู่ในร้าน" },
  "try-this-shirt": { en: "you hold a shirt in a shop", th: "ถือเสื้ออยู่ในร้าน" },
  "too-tight": { en: "you have tried on clothes and they don't fit", th: "ใส่ดูแล้วไม่พอดีตัว" },
  "have-a-bigger-one": { en: "you have tried on clothes and need the next size", th: "ใส่ดูแล้วคับ" },
  "suits-you": { en: "a friend tries on clothes and looks good", th: "เพื่อนลองเสื้อผ้าแล้วดูดี" },
  "the-red-one": {
    en: "you have decided, and tell the seller which one you buy",
    th: "ตัดสินใจแล้วและบอกคนขายว่าจะซื้ออันไหน",
  },
  "where-bus-stop": { en: "you ask somebody on the street", th: "ถามคนบนถนน" },
  "which-bus-old-town": { en: "you ask somebody who waits at the bus stop", th: "ถามคนที่รออยู่ที่ป้าย" },
  "where-buy-ticket": {
    en: "you ask the staff at a station or a pier",
    th: "ถามเจ้าหน้าที่ที่สถานีหรือท่าเรือ",
  },
  "how-many-stops": {
    en: "you show your place on the phone and ask how far to ride",
    th: "เปิดที่หมายในมือถือให้ดูและถามว่าต้องนั่งไปไกลไหม",
  },
  "when-next-one": {
    en: "you ask the staff about the next bus, train or boat",
    th: "ถามเจ้าหน้าที่เรื่องรถหรือเรือคันถัดไป",
  },
  "get-past": { en: "you want to get through a full bus to the door", th: "อยากแทรกคนไปที่ประตูรถ" },
  "take-my-seat": {
    en: "an older person gets on the bus, and you stand up",
    th: "มีผู้สูงอายุขึ้นรถแล้วเราลุกให้",
  },
  "help-you-carry": {
    en: "an older person has a heavy bag, and you offer help",
    th: "เห็นผู้สูงอายุถือของหนักแล้วอยากช่วย",
  },
  "getting-off-here": {
    en: "you are on a bus or shared truck and your stop is here",
    th: "นั่งรถเมล์หรือสองแถวมาถึงที่หมาย",
  },
  "there-yet": {
    en: "you sit on a bus and ask the driver about your stop",
    th: "นั่งอยู่บนรถและถามคนขับเรื่องป้ายที่จะลง",
  },
  "tell-me-when-there": {
    en: "you show the driver or conductor your stop on the phone",
    th: "เปิดป้ายที่จะลงในมือถือให้คนขับหรือกระเป๋ารถดู",
  },
  "take-care": { en: "somebody you know leaves for a trip", th: "คนรู้จักกำลังจะออกเดินทาง" },
  "ticket-to-chiang-mai": {
    en: "you buy a bus or train ticket at the counter",
    th: "ซื้อตั๋วรถที่เคาน์เตอร์",
  },
  "return-ticket": {
    en: "you buy a ticket there and back at the counter",
    th: "ซื้อตั๋วทั้งขาไปและขากลับที่เคาน์เตอร์",
  },
  "window-seat": {
    en: "you buy a ticket, and the staff ask where you want to sit",
    th: "ซื้อตั๋วและเจ้าหน้าที่ถามว่าอยากนั่งตรงไหน",
  },
  "what-time-leave": {
    en: "you ask the staff about your bus or train",
    th: "ถามเจ้าหน้าที่เรื่องรถที่จะขึ้น",
  },
  "which-platform": { en: "you show your train ticket to the staff", th: "ยื่นตั๋วรถไฟให้เจ้าหน้าที่ดู" },
  "missed-my-bus": {
    en: "you came too late, and tell the staff at the station",
    th: "มาไม่ทันและบอกเจ้าหน้าที่ที่สถานี",
  },
  "how-long-stop": {
    en: "a long-distance bus stops for a break, and you ask the driver",
    th: "รถทัวร์แวะพักและถามคนขับ",
  },
  "have-a-booking": {
    en: "you arrive at a hotel or a bus counter",
    th: "มาถึงโรงแรมหรือเคาน์เตอร์รถทัวร์",
  },
  "have-a-room": { en: "you arrive at a hotel without a booking", th: "มาถึงโรงแรมโดยไม่ได้จอง" },
  "see-the-room": {
    en: "you are at a hotel desk and have not paid yet",
    th: "อยู่ที่เคาน์เตอร์โรงแรมและยังไม่ได้จ่ายเงิน",
  },
  "two-nights": { en: "the hotel asks how long you stay", th: "โรงแรมถามว่าจะพักนานเท่าไร" },
  "how-much-a-night": { en: "you ask the price at a hotel desk", th: "ถามราคาที่เคาน์เตอร์โรงแรม" },
  "a-cheaper-one": {
    en: "you hear the price of a room or a thing, and it is too much",
    th: "ได้ยินราคาห้องหรือของแล้วแพงเกินไป",
  },
  "breakfast-included": {
    en: "you ask at a hotel desk what the price covers",
    th: "ถามที่โรงแรมว่าราคานี้มีอะไรบ้าง",
  },
  "a-towel": { en: "you ask the hotel staff", th: "ขอจากพนักงานโรงแรม" },
  "clean-the-room": {
    en: "you ask the hotel staff, for today",
    th: "บอกแม่บ้านหรือพนักงานโรงแรมสำหรับวันนี้",
  },
  "very-noisy": {
    en: "you tell the hotel desk that you can't sleep in your room",
    th: "บอกเคาน์เตอร์โรงแรมว่าพักผ่อนไม่ได้",
  },
  "change-rooms": { en: "there is a problem with your hotel room", th: "ห้องพักมีปัญหา" },
  "nice-and-quiet-here": {
    en: "you tell the hotel staff what you like about the place",
    th: "บอกพนักงานโรงแรมว่าชอบอะไรที่นี่",
  },
  "open-the-window": {
    en: "it is stuffy, and you ask the person who stands beside it",
    th: "ในห้องอบอ้าวและบอกคนที่ยืนใกล้",
  },
  "turn-on-the-fan": {
    en: "you are hot indoors and ask the staff",
    th: "อยู่ในห้องแล้วร้อนและบอกพนักงาน",
  },
  "another-pillow": {
    en: "one is not enough, and you ask the hotel desk",
    th: "ใบเดียวไม่พอและถามเคาน์เตอร์โรงแรม",
  },
  "gecko-in-my-room": {
    en: "you tell the hotel desk, a little surprised, about the small one on the wall",
    th: "บอกเคาน์เตอร์โรงแรมด้วยความตกใจนิดหน่อย หมายถึงตัวเล็กบนผนัง",
  },
  "cant-sleep": {
    en: "you tell a friend in the morning, or the hotel desk at night",
    th: "บอกเพื่อนตอนเช้าหรือบอกโรงแรมตอนกลางคืน",
  },
  "slept-well": { en: "you meet a friend in the morning", th: "เจอเพื่อนตอนเช้า" },
  "checkout-time": {
    en: "you ask the hotel until when you can keep the room",
    th: "ถามโรงแรมว่าอยู่ในห้องได้ถึงเมื่อไร",
  },
  "leaving-tomorrow": {
    en: "you tell the hotel desk, or somebody asks how long you stay",
    th: "บอกเคาน์เตอร์โรงแรม หรือมีคนถามว่าอยู่ถึงเมื่อไร",
  },
  "checking-out": { en: "you hand back the key at the hotel desk", th: "ยื่นกุญแจคืนที่เคาน์เตอร์โรงแรม" },
  "leave-bag-here": {
    en: "you have left the hotel room, but your bus goes in the evening",
    th: "ออกจากห้องพักแล้วแต่รถออกตอนเย็น",
  },
  "call-a-taxi": {
    en: "you ask the hotel desk before you leave",
    th: "ขอให้เคาน์เตอร์โรงแรมช่วยก่อนออกเดินทาง",
  },
  "can-i-go-in": { en: "you stand at the door of a temple or a shop", th: "ยืนอยู่หน้าประตูวัดหรือร้าน" },
  "shoes-off-here": {
    en: "you stand at the door and see shoes outside",
    th: "ยืนอยู่หน้าประตูและเห็นรองเท้าวางอยู่ข้างนอก",
  },
  "admission-fee": {
    en: "you are at the ticket desk of a museum or national park",
    th: "อยู่ที่ช่องขายตั๋วพิพิธภัณฑ์หรืออุทยาน",
  },
  "two-tickets": { en: "you are at the ticket desk of a museum", th: "อยู่ที่ช่องขายตั๋วพิพิธภัณฑ์" },
  "take-photo": {
    en: "you ask at a temple or a market if it is allowed",
    th: "ถามที่วัดหรือตลาดว่าอนุญาตไหม",
  },
  "photo-please": {
    en: "you hold out your phone to a stranger; you want to be in the picture with a friend",
    th: "ยื่นมือถือให้คนที่ไม่รู้จักเพราะอยากมีรูปคู่กับเพื่อน",
  },
  "photo-of-us": {
    en: "you ask a stranger, more politely; you want to be in the picture with a friend",
    th: "ขอคนที่ไม่รู้จักอย่างสุภาพขึ้นเพราะอยากมีรูปคู่กับเพื่อน",
  },
  "can-i-sit-here": { en: "you see an empty seat in a cafe and ask", th: "เห็นที่ว่างในคาเฟ่แล้วถามก่อน" },
  "whats-this": {
    en: "you point at a dish, a fruit or a thing you don't know",
    th: "ชี้อาหาร ผลไม้ หรือของที่ไม่รู้จัก",
  },
  "whats-this-in-thai": {
    en: "you point at a thing and want to learn its name",
    th: "ชี้ของและอยากรู้ชื่อเรียก",
  },
  "wifi-password": { en: "you ask the staff in a cafe", th: "ถามพนักงานในคาเฟ่" },
  "is-the-internet-fast": {
    en: "you want to work in a cafe or rent a room, and ask first",
    th: "อยากนั่งทำงานในคาเฟ่หรือเช่าห้อง และถามก่อน",
  },
  "charge-my-phone": {
    en: "you see a socket in a cafe and ask the staff",
    th: "เห็นปลั๊กในคาเฟ่และถามพนักงาน",
  },
  "what-time-close": {
    en: "you ask the staff of a shop or a cafe about today",
    th: "ถามพนักงานร้านหรือคาเฟ่ว่าวันนี้เปิดถึงเมื่อไร",
  },
  "one-hour-massage": {
    en: "you are at the front desk of a massage shop",
    th: "อยู่ที่เคาน์เตอร์ร้านนวด",
  },
  "softer-please": {
    en: "you are getting a massage and it is too strong",
    th: "กำลังนวดอยู่และหมอนวดกดหนักเกินไป",
  },
  "harder-please": {
    en: "you are getting a massage and it is too light",
    th: "กำลังนวดอยู่และหมอนวดกดน้อยเกินไป",
  },
  "that-hurts": { en: "the massage therapist presses a sore place", th: "หมอนวดกดโดนจุดที่ปวด" },
  "please-stop": {
    en: "you want the massage to stop now, politely but clearly",
    th: "ระหว่างนวดอยากให้หมอนวดพอทันที แต่ยังสุภาพ",
  },
  "leave-at-lobby": {
    en: "a delivery rider calls or writes that your food is here",
    th: "ไรเดอร์โทรหรือส่งข้อความว่าของมาถึงแล้ว",
  },
  "wait-a-moment": {
    en: "a delivery rider or a driver is waiting for you",
    th: "ไรเดอร์หรือคนขับกำลังคอยเราอยู่",
  },
  "coming-down": {
    en: "a delivery rider waits downstairs, and you are on your way",
    th: "ไรเดอร์อยู่ข้างล่างและเรากำลังออกจากห้อง",
  },
  "send-me-a-message": {
    en: "a rider phones and speaks too fast for you",
    th: "ไรเดอร์โทรมาและพูดเร็วจนฟังไม่ทัน",
  },
  "parcel-arrived": { en: "you ask at the front desk of your condo", th: "ถามที่เคาน์เตอร์คอนโด" },
  "aircon-not-cold": { en: "you tell the condo office what is broken", th: "แจ้งนิติคอนโดว่ามีอะไรเสีย" },
  "no-hot-water": {
    en: "you tell the condo office that the shower heater does not work",
    th: "แจ้งนิติคอนโดว่าเครื่องทำน้ำอุ่นมีปัญหา",
  },
  "water-leaking": {
    en: "you tell the condo office what is wrong in your room",
    th: "แจ้งนิติคอนโดว่าในห้องมีปัญหาอะไร",
  },
  "toilet-blocked": {
    en: "you tell the condo office what is wrong in your room",
    th: "แจ้งนิติคอนโดว่าในห้องมีปัญหาอะไร",
  },
  "internet-down": { en: "you tell the condo office what is wrong", th: "แจ้งนิติคอนโดว่ามีปัญหาอะไร" },
  "door-wont-close": {
    en: "you tell the condo office or a technician what is broken",
    th: "แจ้งนิติคอนโดหรือช่างว่ามีอะไรเสีย",
  },
  "aircon-technician": {
    en: "something in your room is broken, and you ask the condo office",
    th: "ของในห้องเสียและขอให้นิติคอนโดช่วย",
  },
  "room-512": {
    en: "the condo office asks where you live in the building",
    th: "นิติคอนโดถามว่าอยู่ห้องไหน",
  },
  "time-tomorrow": {
    en: "you write to a technician or a landlord to arrange a visit",
    th: "ส่งข้อความนัดช่างหรือเจ้าของห้อง",
  },
  "works-now": {
    en: "the technician has finished the repair, and you tried it",
    th: "ช่างซ่อมเสร็จและเราลองดูแล้ว",
  },
  "how-much-a-month": { en: "you look at a room and ask about the rent", th: "ดูห้องเช่าและถามราคา" },
  "electricity-bill": {
    en: "you ask the condo office what you must pay",
    th: "ถามนิติคอนโดว่าต้องจ่ายเท่าไร",
  },
  "stay-another-month": {
    en: "your rent ends soon, and you ask the landlord",
    th: "ใกล้หมดสัญญาเช่าและถามเจ้าของห้อง",
  },
  "rent-transferred": {
    en: "you have paid by bank app and tell the landlord",
    th: "จ่ายผ่านแอปธนาคารแล้วและบอกเจ้าของห้อง",
  },
  "lost-my-key": {
    en: "you can't open your room and tell the front desk",
    th: "เข้าห้องไม่ได้และบอกเคาน์เตอร์",
  },
  "wash-these": { en: "you hand over a bag of clothes at a laundry shop", th: "ยื่นถุงเสื้อผ้าที่ร้านซักรีด" },
  "laundry-ready": {
    en: "you come back to the laundry shop for your clothes",
    th: "กลับมารับเสื้อผ้าที่ร้านซักรีด",
  },
  "sim-card": { en: "you are in a phone shop or a 7-Eleven", th: "อยู่ในร้านมือถือหรือเซเว่น" },
  "for-one-month": {
    en: "the phone shop asks how long you need the SIM card",
    th: "ร้านมือถือถามว่าจะใช้ซิมนานเท่าไร",
  },
  "top-up": {
    en: "you want credit for your phone, at a shop or a 7-Eleven",
    th: "อยากได้เงินในมือถือเพิ่ม ที่ร้านหรือเซเว่น",
  },
  "doesnt-work": {
    en: "you bring back a SIM card or a charger to the shop",
    th: "เอาซิมหรือที่ชาร์จกลับมาที่ร้าน",
  },
  "set-it-up": {
    en: "you have a new SIM card and hand your phone to the shop staff",
    th: "ซื้อซิมใหม่แล้วยื่นมือถือให้พนักงาน",
  },
  "what-time-open": {
    en: "you ask about a shop, a bank or an office",
    th: "ถามเรื่องร้าน ธนาคาร หรือสำนักงาน",
  },
  "where-to-queue": {
    en: "you come into a bank or an office with many people",
    th: "เข้าไปในธนาคารหรือสำนักงานที่คนเยอะ",
  },
  "change-money": {
    en: "you are at an exchange counter with foreign money",
    th: "อยู่ที่เคาน์เตอร์พร้อมเงินต่างประเทศ",
  },
  "send-this": { en: "you hand over a parcel at the post office", th: "ยื่นพัสดุที่ไปรษณีย์" },
  "where-to-sign": {
    en: "you have a form in front of you at a bank or an office",
    th: "มีแบบฟอร์มอยู่ตรงหน้าที่ธนาคารหรือสำนักงาน",
  },
  "need-my-passport": {
    en: "you are at a bank or a phone shop and ask which paper they need",
    th: "อยู่ที่ธนาคารหรือร้านมือถือและถามเรื่องเอกสาร",
  },
  "a-haircut": {
    en: "you walk into a hairdresser's and say why you came",
    th: "เดินเข้าร้านทำผมและบอกว่ามาทำอะไร",
  },
  "just-a-trim": { en: "the hairdresser asks how much to cut off", th: "ช่างถามว่าจะเอาออกแค่ไหน" },
  "like-this-photo": { en: "you show the hairdresser a photo", th: "ยื่นรูปทรงผมให้ช่างดู" },
  "a-bit-shorter": {
    en: "you look in the mirror, and it is still too long",
    th: "ดูกระจกแล้วผมยังยาวไป",
  },
  "not-too-short": { en: "you tell the hairdresser before the first cut", th: "บอกช่างก่อนเริ่มตัด" },
  "what-are-you-doing": { en: "you write to or call a friend", th: "ส่งข้อความหรือโทรหาเพื่อน" },
  "free-tonight": {
    en: "you want to go out with a friend in the evening",
    th: "อยากชวนเพื่อนออกไปข้างนอกตอนเย็น",
  },
  "lets-go-eat": { en: "you invite a friend who is with you", th: "ชวนเพื่อนที่อยู่ด้วยกัน" },
  "where-shall-we-meet": {
    en: "you and a friend have a plan and need a place",
    th: "มีนัดกับเพื่อนแล้วแต่ยังไม่ได้ตกลงสถานที่",
  },
  "what-time": {
    en: "you and a friend have a plan and need a time",
    th: "มีนัดกับเพื่อนแล้วแต่ยังไม่ได้ตกลงเวลา",
  },
  "see-you-at-seven": {
    en: "you and a friend agree on the time for this evening",
    th: "ตกลงเวลานัดเย็นนี้กับเพื่อน",
  },
  "cant-go-today": { en: "a friend invites you, but you have no time", th: "เพื่อนชวนแต่เราไม่ว่าง" },
  "any-free-table": {
    en: "you come to a restaurant, or phone it",
    th: "มาถึงหน้าร้านอาหารหรือโทรไปถาม",
  },
  "book-a-table": { en: "you phone a restaurant", th: "โทรไปที่ร้านอาหาร" },
  "for-tonight": { en: "the restaurant asks for which day you book", th: "ร้านอาหารถามว่าจองวันไหน" },
  "for-four-people": { en: "the restaurant asks how many are coming", th: "ร้านอาหารถามว่ามากี่ท่าน" },
  "on-my-way": {
    en: "a friend is waiting, and you have already left",
    th: "เพื่อนรออยู่และเราออกมาแล้ว",
  },
  "where-are-you-now": { en: "you phone a friend you are going to meet", th: "โทรหาเพื่อนที่นัดไว้" },
  "in-front-of-7-eleven": {
    en: "a friend or a driver looks for you",
    th: "เพื่อนหรือคนขับกำลังตามหาเรา",
  },
  "sorry-im-late": { en: "a friend has waited for you", th: "เพื่อนรอเราอยู่นาน" },
  "what-did-you-do-yesterday": { en: "you make small talk with a new friend", th: "ชวนเพื่อนใหม่คุย" },
  "so-full": {
    en: "you have eaten a lot, and somebody offers you more",
    th: "กินไปเยอะแล้วและมีคนชวนให้กินอีก",
  },
  "want-to-go-to-the-sea": {
    en: "you and a friend talk about where to go",
    th: "คุยกับเพื่อนว่าจะไปเที่ยวไหน",
  },
  "want-to-come-along": {
    en: "you have a plan and invite a friend to join",
    th: "มีแผนอยู่แล้วและชวนเพื่อน",
  },
  "add-on-line": {
    en: "you want to stay in touch with somebody you just met",
    th: "อยากติดต่อกับคนที่เพิ่งรู้จัก",
  },
  "sea-is-beautiful": { en: "you arrive at the beach with a friend", th: "ไปถึงชายหาดกับเพื่อน" },
  "can-you-swim": {
    en: "you ask a friend if they have learned how",
    th: "ถามเพื่อนว่าเคยเรียนมาหรือเปล่า",
  },
  "lets-go-swimming": {
    en: "you are at the beach and invite a friend into the water",
    th: "อยู่ที่ชายหาดและชวนเพื่อนลงน้ำ",
  },
  "water-is-cold": { en: "you put your foot in the sea", th: "เอาเท้าจุ่มทะเล" },
  "shower-here": {
    en: "you ask a seller on the beach where to wash off the salt",
    th: "ถามคนขายที่ชายหาดเพราะอยากล้างน้ำเค็ม",
  },
  "sit-in-the-shade": {
    en: "you rent a mat or chairs on the beach, and it is very sunny",
    th: "เช่าเสื่อหรือเก้าอี้ที่ชายหาดและแดดแรง",
  },
  "one-mat": { en: "you rent something to sit on at the beach", th: "เช่าที่รองนั่งที่ชายหาด" },
  "one-coconut": { en: "you want a whole one to drink from", th: "อยากได้ทั้งลูกเพื่อดื่มน้ำ" },
  "some-ice": { en: "you already have a drink, and it is warm", th: "มีเครื่องดื่มแล้วแต่ไม่เย็น" },
  "table-by-the-sea": { en: "you come to a restaurant on the beach", th: "มาถึงร้านอาหารที่ชายหาด" },
  "one-grilled-fish": { en: "you order at a restaurant by the sea", th: "สั่งอาหารที่ร้านริมทะเล" },
  "is-this-fresh": { en: "you point at fish or seafood on ice", th: "ชี้ปลาหรืออาหารทะเลบนน้ำแข็ง" },
  "is-this-one-spicy": { en: "you point at a dish on the menu", th: "ชี้อาหารในเมนู" },
  "well-share-everything": {
    en: "the waiter asks who gets which dish",
    th: "พนักงานถามว่าจานไหนของใคร",
  },
  "another-plate-of-rice": {
    en: "you are eating with friends, and the plain rice is gone",
    th: "กินกับเพื่อนและข้าวสวยหมดแล้ว",
  },
  "have-a-fork": { en: "you ask the staff in a restaurant", th: "ขอจากพนักงานในร้านอาหาร" },
  "how-much-boat": { en: "you ask about a boat trip at the beach", th: "ถามเรื่องทริปเรือที่ชายหาด" },
  "how-many-islands": {
    en: "you ask about a boat trip before you book",
    th: "ถามเรื่องทริปเรือก่อนจอง",
  },
  "where-get-on-boat": {
    en: "you have a boat ticket and ask at the pier",
    th: "มีตั๋วแล้วและถามที่ท่าเรือ",
  },
  "are-we-going-now": {
    en: "you ask the crew if it is about to start",
    th: "ถามลูกเรือว่าใกล้เริ่มเดินทางแล้วใช่ไหม",
  },
  "when-boat-back": { en: "you ask the crew about the trip home", th: "ถามลูกเรือเรื่องขากลับ" },
  "im-here": {
    en: "you stand at your friend's gate and call or write",
    th: "ยืนอยู่หน้าบ้านเพื่อนแล้วโทรหรือส่งข้อความ",
  },
  "is-anyone-home": { en: "you call out at an open door or gate", th: "ตะโกนเรียกที่ประตูบ้านที่เปิดอยู่" },
  "long-time-no-see": {
    en: "you meet a friend again after months",
    th: "เจอเพื่อนอีกครั้งหลังจากหลายเดือน",
  },
  "brought-you-something": {
    en: "you visit a friend and hold out a small present",
    th: "ไปบ้านเพื่อนและยื่นของเล็ก ๆ ให้",
  },
  "this-is-my-friend": {
    en: "you introduce the person who stands beside you",
    th: "แนะนำคนที่ยืนอยู่ข้าง ๆ",
  },
  "lovely-home": {
    en: "you come into a friend's house for the first time",
    th: "เข้าบ้านเพื่อนเป็นครั้งแรก",
  },
  "can-i-help": {
    en: "your friend is cooking, and you offer a hand",
    th: "เพื่อนกำลังทำอาหารและเราเสนอตัว",
  },
  "smells-so-good": {
    en: "the food comes to the table, before you taste it",
    th: "อาหารมาถึงโต๊ะและยังไม่ได้ชิม",
  },
  "made-this-yourself": {
    en: "you are impressed by the food at a friend's home",
    th: "ประทับใจอาหารที่บ้านเพื่อน ไม่ได้สงสัย",
  },
  "what-dish-is-this": { en: "you point at a dish on a friend's table", th: "ชี้อาหารบนโต๊ะที่บ้านเพื่อน" },
  "just-a-little": { en: "a friend fills your plate", th: "เพื่อนกำลังตักอาหารให้" },
  "some-more-please": {
    en: "you like the food at a friend's home and want more",
    th: "อาหารที่บ้านเพื่อนถูกใจและอยากกินเพิ่ม",
  },
  "thats-enough": { en: "a friend keeps filling your plate", th: "เพื่อนตักอาหารให้ไม่หยุด" },
  "live-with-family": {
    en: "you talk with a new friend about their home",
    th: "คุยกับเพื่อนใหม่เรื่องที่บ้าน",
  },
  "have-any-children": {
    en: "you talk with a new friend about their family",
    th: "คุยกับเพื่อนใหม่เรื่องครอบครัว",
  },
  "have-any-pets": { en: "you talk with a new friend about their home", th: "คุยกับเพื่อนใหม่เรื่องที่บ้าน" },
  "everyone-is-kind": {
    en: "you praise the people of the house or the area",
    th: "ชมคนในบ้านหรือคนในย่านนั้น",
  },
  "have-to-go-now": {
    en: "you are at a friend's home, and it is time to leave",
    th: "อยู่บ้านเพื่อนและถึงเวลากลับ",
  },
  "thank-you-for-today": {
    en: "you say goodbye after a day at a friend's home",
    th: "ลาเจ้าของบ้านหลังจากใช้เวลาด้วยกันทั้งวัน",
  },
  "come-and-visit-me": {
    en: "you say goodbye to a friend and invite them back; no fixed date",
    th: "ลาเพื่อนและชวนกลับ ไม่ได้กำหนดวัน",
  },
  "get-home-safely": { en: "a friend leaves for home", th: "เพื่อนกำลังจะกลับ" },
  "happy-birthday": { en: "it is a friend's special day", th: "วันพิเศษประจำปีของเพื่อน" },
  "this-is-a-present": {
    en: "you hand a friend something on their birthday",
    th: "ยื่นของให้เพื่อนในวันเกิด",
  },
  "hope-you-like-it": { en: "you give a friend a present", th: "ให้ของขวัญเพื่อน" },
  "my-treat": { en: "the bill comes, and you pay for everybody", th: "บิลมาแล้วและเราจะจ่ายให้ทุกคน" },
  "photo-together": {
    en: "you are with friends and want everybody in one picture",
    th: "อยู่กับเพื่อน ๆ และอยากมีรูปหมู่",
  },
  "when-is-your-birthday": { en: "you ask a friend for the date", th: "ถามวันที่กับเพื่อน" },
  "my-birthday-in-may": { en: "a friend asks about your birthday", th: "เพื่อนถามว่าเกิดเมื่อไร" },
  "happy-new-year": { en: "you greet somebody around 1 January", th: "ทักทายช่วงวันที่ 1 มกราคม" },
  "good-luck": { en: "a friend has an exam or a new job", th: "เพื่อนกำลังจะสอบหรือเริ่มงานใหม่" },
  "happy-songkran": {
    en: "you greet somebody in the middle of April",
    th: "ทักทายช่วงกลางเดือนเมษายน",
  },
  "dont-splash-me": {
    en: "it is Songkran, and you want to stay dry",
    th: "ช่วงสงกรานต์และไม่อยากเปียก",
  },
  "dont-feel-well": {
    en: "you tell a pharmacist, before any details",
    th: "บอกเภสัชกรก่อนจะเล่ารายละเอียด",
  },
  headache: { en: "you tell a pharmacist what is wrong", th: "บอกอาการกับเภสัชกร" },
  "stomach-hurts": { en: "you tell a pharmacist what is wrong", th: "บอกอาการกับเภสัชกร" },
  "have-a-fever": { en: "you tell a pharmacist what is wrong", th: "บอกอาการกับเภสัชกร" },
  "it-hurts-here": { en: "you point at a part of your body", th: "ชี้จุดบนร่างกาย" },
  "my-friend-is-ill": { en: "you come to a pharmacy for somebody else", th: "มาร้านยาแทนคนอื่น" },
  "medicine-for-this": {
    en: "you show or describe your problem in a pharmacy",
    th: "ให้เภสัชกรดูหรือเล่าอาการ",
  },
  "how-many-times-a-day": { en: "the pharmacist gives you medicine", th: "เภสัชกรยื่นยาให้" },
  "get-well-soon": { en: "a friend has a cold", th: "เพื่อนเป็นหวัด" },
  "fell-off-scooter": {
    en: "you say what happened after a scooter accident",
    th: "เล่าว่าเกิดอะไรขึ้นหลังมอเตอร์ไซค์เกิดอุบัติเหตุ",
  },
  "lost-my-phone": {
    en: "you can't find it and ask people for help",
    th: "หาไม่เจอและขอให้คนแถวนั้นช่วย",
  },
  "dont-know-this-person": {
    en: "somebody follows or bothers you, and you tell people nearby",
    th: "มีคนตามหรือรบกวนและเราบอกคนรอบข้าง",
  },
  "first-time": {
    en: "you come to a Muay Thai class and tell the trainer",
    th: "มาเรียนมวยไทยและบอกครู",
  },
  "borrow-gloves": {
    en: "you have none of your own at the Muay Thai gym",
    th: "มาค่ายมวยแต่ไม่มีของตัวเอง",
  },
  "how-much-a-class": { en: "you ask at a Muay Thai gym", th: "ถามที่ค่ายมวย" },
  "next-class-time": { en: "you ask at a Muay Thai gym", th: "ถามที่ค่ายมวย" },
  "show-me-again": {
    en: "the trainer showed you a move, and it was too fast",
    th: "ครูมวยทำท่าให้ดูแต่เร็วไป",
  },
  "like-this": {
    en: "you copy the trainer's move and check it",
    th: "ทำท่าตามครูมวยและอยากรู้ว่าถูกหรือเปล่า",
  },
  "go-lighter": { en: "your trainer or partner hits too hard", th: "ครูมวยหรือคู่ซ้อมออกแรงมากเกินไป" },
  "one-more-round": {
    en: "you train with your Muay Thai trainer and are not finished yet",
    th: "ซ้อมกับครูมวยและยังอยากซ้อมต่อ",
  },
  "get-some-water": {
    en: "you want to leave the training for a drink",
    th: "อยากออกจากการซ้อมไปดื่มน้ำ",
  },
  "short-rest": { en: "you are out of breath in training", th: "ซ้อมจนหอบ" },
  "leg-hurts": {
    en: "you tell the trainer, so that they change the exercise",
    th: "บอกครูมวยให้เปลี่ยนท่าฝึก",
  },
  "see-you-tomorrow": {
    en: "you leave the gym and will be back the next day",
    th: "ออกจากค่ายมวยและจะมาอีกในวันถัดไป",
  },
  "come-again-on-thursday": {
    en: "you leave the gym and say which day you will be back",
    th: "ออกจากค่ายมวยและบอกว่าจะมาวันไหน",
  },
  "im-a-programmer": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "im-an-engineer": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "im-a-designer": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "im-a-chef": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "im-a-nurse": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "im-a-doctor": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "my-own-business": { en: "somebody asks what you do", th: "มีคนถามว่าทำอาชีพอะไร" },
  "no-skin": { en: "you order chicken rice or stewed pork leg", th: "สั่งข้าวมันไก่หรือข้าวขาหมู" },
  "sauce-on-the-side": {
    en: "you order chicken rice or fried chicken and want the sauce in its own bowl or bag",
    th: "สั่งข้าวมันไก่หรือไก่ทอดและไม่อยากให้ราดมา",
  },
  "less-rice": { en: "you order chicken rice or stewed pork leg", th: "สั่งข้าวมันไก่หรือข้าวขาหมู" },
  "fewer-noodles": { en: "you order noodle soup or stir-fried noodles", th: "สั่งก๋วยเตี๋ยวหรือผัดเส้น" },
  "no-fat": { en: "you order stewed pork leg", th: "สั่งข้าวขาหมู" },
  "chicken-breast": {
    en: "the seller asks which part of the chicken you want",
    th: "คนขายถามว่าเอาไก่ส่วนไหน",
  },
  "no-rice": { en: "you order a dish that comes with rice", th: "สั่งอาหารที่ปกติมากับข้าว" },
  "no-pepper": { en: "you order rice porridge", th: "สั่งโจ๊กหรือข้าวต้ม" },
  "more-minced-pork": { en: "you order a dish and pay for extra meat", th: "สั่งอาหารและยอมจ่ายเพิ่ม" },
  "more-chicken": { en: "you order a dish and pay for extra meat", th: "สั่งอาหารและยอมจ่ายเพิ่ม" },
  "more-crispy-pork": { en: "you order a dish and pay for extra meat", th: "สั่งอาหารและยอมจ่ายเพิ่ม" },
  "more-beef": { en: "you order a dish and pay for extra meat", th: "สั่งอาหารและยอมจ่ายเพิ่ม" },
  "more-shrimp": { en: "you order a dish and pay for extra seafood", th: "สั่งอาหารและยอมจ่ายเพิ่ม" },
  "boiled-egg": {
    en: "you order stewed pork leg or noodles, and the stall has eggs ready",
    th: "สั่งข้าวขาหมูหรือก๋วยเตี๋ยวที่มีไข่ให้เลือก",
  },
  "use-dont-drink": { en: "somebody offers you alcohol", th: "มีคนชวนดื่มเหล้าหรือเบียร์" },
  "use-can-i-walk-there": {
    en: "you ask if a place is close enough to go on foot",
    th: "ถามว่าที่หมายใกล้พอจะไม่ต้องนั่งรถไหม",
  },
  "use-cant-walk-there": {
    en: "you tell somebody that a place is too far to go on foot",
    th: "บอกว่าที่หมายไกลเกินไป ต้องนั่งรถ",
  },
  "use-off-to-bed": { en: "you say good night to a friend", th: "ลาเพื่อนตอนดึก" },
  "use-slept-little": { en: "a friend asks why you look tired", th: "เพื่อนถามว่าทำไมดูเพลีย" },
  "use-awake-yet": { en: "you write to a friend in the morning", th: "ส่งข้อความหาเพื่อนตอนเช้า" },
  "use-just-woke-up": { en: "a friend calls you in the morning", th: "เพื่อนโทรมาตอนเช้า" },
  "use-getting-up-tomorrow": {
    en: "you and a friend plan the next morning",
    th: "วางแผนเช้าวันรุ่งขึ้นกับเพื่อน",
  },
  "use-long-wait": {
    en: "you order food or come to a full restaurant",
    th: "สั่งอาหารหรือไปร้านที่คนเยอะ",
  },
  "build-where-is-it": { en: "you look for something or somewhere", th: "กำลังหาของหรือสถานที่" },
  "build-like-mango": {
    en: "a fruit seller or a friend asks what you like",
    th: "คนขายผลไม้หรือเพื่อนถามว่าชอบอะไร",
  },
};

/** The Thai of the Cues, which already say in English when a reaction is said. */
export const nativeCues: Readonly<Record<string, string>> = {
  "no-worries": "เพื่อนบ้านทำกาแฟหกนิดหน่อยแล้วขอโทษ",
  "thats-right": "เพื่อนบ้านถามว่าเราชื่อแซมใช่ไหม",
  "ok-can-do": "เพื่อนบ้านชวนกินข้าวกลางวันตอนบ่ายโมง",
  "really-really-delicious": "แม่ค้าให้ชิมต้มจืดหม้อใหม่",
  awesome: "เพื่อนเพิ่งได้งานใหม่",
  "so-cute": "เพื่อนให้ดูรูปลูกหมา",
  "so-beautiful": "เพื่อนให้ดูรูปทะเลตอนพระอาทิตย์ตก",
  "so-funny": "เพื่อนให้ดูรูปทรงผมที่ตัดออกมาแย่มาก",
  "so-good-at-this": "เพิ่งรู้ว่าเพื่อนเป็นคนถ่ายรูปพวกนี้ทั้งหมด",
  "oh-no": "แว่นกันแดดของเพื่อนตกทะเล",
  "what-a-pity": "ร้านก๋วยเตี๋ยวร้านโปรดปิดกิจการ",
  "you-can-do-it": "เพื่อนจะสอบใบขับขี่อาทิตย์นี้",
  congratulations: "พี่สาวหรือน้องสาวของเพื่อนเพิ่งคลอดลูก",
  really: "เพื่อนบอกว่าค่าตัดผมสองพันบาท",
  "me-too": "เพื่อนพูดว่า “หิวแล้ว”",
  "good-idea": "เพื่อนชวนนั่งเรือข้ามฟาก",
  great: "เพื่อนนัดสิบโมงได้ ซึ่งเป็นเวลาที่เราสะดวกที่สุด",
  "of-course": "เพื่อนถามว่าพาเพื่อนอีกคนมาด้วยได้ไหม",
  "thats-fine-too": "เรือเต็ม เพื่อนเลยอยากนั่งรถเมล์แทน",
  "oh-i-see": "เพื่อนอธิบายว่าทำไมวันนี้เรือหมดเร็ว",
  "lets-go": "ทุกคนใส่รองเท้าพร้อมแล้ว",
  "see-you-later": "เพื่อนกลับบ้านก่อนและจะมาเจอเราอีกตอนสิบโมง",
  "be-careful": "เพื่อนก้าวลงถนนขณะที่มอเตอร์ไซค์กำลังมา",
  cheers: "เพื่อนยกแก้วขึ้น",
  "that-was-fun": "ลากันหลังจากเที่ยวด้วยกันทั้งเย็น",
  "sorry-for-your-loss": "เพื่อนบอกว่าคุณยายเพิ่งเสีย",
  "worn-out": "ระฆังดังหลังซ้อมครบยกที่สาม",
};

/** The moment of whole families of short lines, by how their ids begin. */
export const nativeFamilySituations: readonly (readonly [string, Asked])[] = [
  ["from-", { en: "somebody asks where you are from", th: "มีคนถามว่าเป็นคนที่ไหน" }],
  [
    "order-",
    { en: "you order at a food stall, as shortly as people do", th: "สั่งอาหารที่ร้านแบบสั้น ๆ" },
  ],
  ["hobby-ask-", { en: "you ask a new friend about their free time", th: "ถามเพื่อนใหม่เรื่องเวลาว่าง" }],
  ["hobby-", { en: "a new friend asks about your free time", th: "เพื่อนใหม่ถามเรื่องเวลาว่าง" }],
  [
    "build-",
    {
      en: "a learner practises one piece of a longer sentence; it does not have to work alone",
      th: "ผู้เรียนฝึกทีละส่วนของประโยคที่ยาวกว่า ไม่จำเป็นต้องพูดเดี่ยว ๆ ได้",
    },
  ],
];
