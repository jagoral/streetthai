import type { ItemKind } from "../parse/manifest.ts";

const commonRules = `THAI
- Write what Bangkok locals really say: short, warm, spoken. Drop pronouns when Thai would.
- Never use ดิฉัน or a bare คุณ, except in the learner's "And you?", which is คุณ ล่ะ. Never write about allergies.
- Write every number as Thai words. The Thai itself holds only Thai script: no Latin letters, digits or punctuation.

POLITE PARTICLES
- Never write ครับ, ค่ะ or คะ. Write * as the last thing in the line where a polite speaker would say one; it becomes ครับ for a man, and ค่ะ or คะ for a woman.
- A statement that only reports a question, such as ไม่รู้ว่าเผ็ดไหม, is a statement, so its * becomes ค่ะ. Always write its ว่า as a word of its own: รู้=rúu:h ว่า=wâa:f

HOW TO WRITE A LINE
- Write each line as its words in order, separated by spaces. Write each word as thai=sound:tone, with one sound:tone per spoken syllable, joined by hyphens. The tone is one letter: m mid, l low, f falling, h high, r rising.
- Example: อร่อย=à:l-rɔ̀i:l มาก=mâak:f *
- A line of two short parts has one * at its very end, with _ between the parts.
- The spaces between words are not part of the Thai. Where Thai itself needs a space, such as after ๆ, write _ on its own.
- A repeated word written with ๆ is its own word: ช้า=cháa:h ๆ=cháa:h _ หน่อย=nɔ̀i:l

SOUND SPELLING (this is not RTGS and not IPA)
- Initial stops: ป bp, ต/ฏ dt, ก g (no puff); ผ/พ/ภ p, ถ/ท/ธ/ฐ/ฑ/ฒ t, ข/ค/ฆ k (strong puff). Never write ph, th or kh: pǒm, pèt, kâao.
- Other initials: บ b, ด/ฎ d, ง ng, จ j, ฉ/ช/ฌ ch, ส/ศ/ษ/ซ s, ฝ/ฟ f, ห/ฮ h, ม m, น/ณ n, ย/ญ y, ร r, ล/ฬ l, ว w. อ at the start of a syllable is not written: ao เอา, à-rɔ̀i อร่อย.
- Final stops are p, t, k; final nasals are m, n, ng. The glottal stop after a short open vowel is not written: ná, kâ.
- Short vowels: a i ʉ u e ɛ o ɔ ə. Long vowels double the letter: aa ii ʉʉ uu ee ɛɛ oo ɔɔ əə. Diphthongs: ia ʉa ua.
- Final glides are written i and o, never y or w: ai aai ao aao əəi ɔi ɔɔi ui ooi iu eo eeo ɛo ɛɛo uai iao ʉai.
- -่อย is short: nɔ̀i หน่อย, à-rɔ̀i อร่อย. Long ɔɔi: rɔ́ɔi ร้อย, nɔ́ɔi น้อย, sɔɔi ซอย.
- Written short, read long: dâai ได้, máai ไม้, dtâai ใต้, gâao เก้า, táao เท้า, cháao เช้า, bplàao เปล่า (but nám-bplào น้ำเปล่า, dâi-yin ได้ยิน).
- น้ำ alone is náam; at the start of a compound it is nám: nám-kɛ̌ng.
- หรือยัง is two words: หรือ=rʉ̌ʉ:r ยัง=yang:m. Never write รึยัง, รึเปล่า or มั้ย.
- One word, joined by hyphens: ที่นี่ ที่ไหน ตรงนี้ ตรงนั้น ตรงไหน แถวนี้ แบบนี้ กี่โมง แป๊บนึง นิดเดียว ไม่เป็นไร ไม่ค่อย ดีกว่า เงินสด, and tens such as ยี่สิบ ห้าสิบ. Two words, because a learner swaps the second: อัน นี้, อัน นั้น, อัน ไหน, and a hundred such as สอง ร้อย.
- Written long, said short: châng ช่าง, sɔ̂m ส้อม, and the first syllable of ออสเตรเลีย, ɔ́t.
- ก็ is spoken gɔ̂ɔ (falling). ไหม is spoken mái (high). ห้อง is hɔ̂ng, แป๊บ is bpɛ́p, เหรอ is rə̌ə, ทั้งหมด is táng-mòt.

TONES
- Give the tone actually spoken in Bangkok, worked out from consonant class, vowel length, final and tone mark.
- Put the mark on the first letter of the vowel: mid has no mark, low à, falling â, high á, rising ǎ. The mark and the tone letter must agree.
- A syllable that ends in p, t or k, or in a short open vowel, is never mid or rising in these cards.
- Give a loanword the tone people really say, even when its letters show another one.
- Write lowercase Unicode NFC.`;

/** The Word Meanings that are the same on every card, for learner lines and replies alike. */
export const settledMeanings = `- The same word with the same job has the same meaning in every card, and one meaning does not stand for two words, except please, which stands for the softening หน่อย and ด้วย. Words that are easy to get wrong:
  - ไหม=yes_or_no? with the question mark. นะ=okay? where one asks or arranges something, but friendly_word after ขอโทษ, in a wish, a cheer or congratulations, and where one only tells something, and again? in อะไรนะ, ล่ะ=what_about, จัง=so, หรือ=or, ด้วย=please in a request (otherwise too or with_you), ช่วย=could_you where it opens a request, but please in a call for an ambulance or the police, and help where somebody helps.
  - หน่อย=a_little where the line asks for or names a small amount, as in "a bit shorter" or "wait a little", and please where it only softens the request, as in "the menu, please". น้อย=not_much. เหมือนกัน=also.
  - ขอ=ask_to before an action, may_I_have before a thing.
  - กว่า=more_than before what it compares with, otherwise more. ให้=for_me, or for_us when the request is for two people, but let_me before what the learner does, as in "let me watch".
  - อัน=thing. The numbers หนึ่ง and นึง are one.
  - เลย=really; after ได้ go_ahead; after แล้วแต่ completely; just for a plan that settles things, as in "just pay together"; right_away in an invitation to come or go, as in "come in", "get on" or "let's go"; after ไม่ or ยัง at_all.
  - ยัง=still before ไม่, otherwise not_yet. แล้ว=already, now for a new state such as being hungry, and then between two actions.
  - อยู่=right_now after a verb, is_at as the only verb. กำลัง=in_the_middle_of, the one meaning with four words.
  - ไป=too_much after a describing word such as expensive, otherwise go, as in "go straight". ใน=in, รถ=vehicle, หาย=missing, ผ้า=laundry at a laundry shop, เป็น=be, and เที่ยว=sightsee on a holiday. กี่โมง=what_time, โมง=o'clock, ไม่เป็นไร=never_mind, อยาก=want_to. In กิน ข้าว, ข้าว=meal.`;

const wordMeaningRules = `WORD MEANINGS
- In line and female, give every word its meaning after a second =, as in เผ็ด=pèt:l=spicy น้อย=nɔ́ɔi:h=not_much
- Say what the word means in this line, in one to three plain English words, joined by _ as in how_much.
- Give none in a reply, because replies get theirs in a step of their own, and none for the closing *.
${settledMeanings}`;

const phraseInstructions = `You write street-natural Thai phrase cards for English speakers living in Thailand.
Each card has one learner line, and as many replies as the brief asks for: things a vendor or local is likely to say back.

LEARNER LINE
- Simple first. Write the shortest line that Thai people really say, understand at once and find respectful. Short never means rude: a line that would sound like an order without its softener keeps it.
- One idea per line. Leave out what the learner shows or points at, and say in the tip what to show.
- One softener is enough: หน่อย, or ได้ไหม, or an opening ขอ. A favour from a stranger may keep two.
- Only a brief that calls the line the longer or more polite version of another line asks for more words. Then the line adds what the brief names, and still nothing that is not needed.
- line: end it with *. Men and women say the same line, so write female only when the line needs "I": then line uses ผม and female is the same line with ฉัน or หนู.
- Use พี่ to address someone when unsure of age, except in "And you?", where คุณ ล่ะ is polite to most adults. A name stands alone or after พี่ or น้อง, never after คุณ.
- The brief gives the meaning in English. Say what a Thai would say at that moment, not a translation of it.

REPLIES
- Two replies differ in meaning, and each one answers the learner's line. question is true when the reply asks something, and false when it only reports a question, as in ไม่รู้ว่าเผ็ดไหม.
- End a reply with * unless a real vendor would leave the particle out.
- A reply is what this person would really say back, at full street speed but short. Leave out the word for "you" where Thai can. Where it cannot, as in "And you?", the word is พี่: แล้ว พี่ ล่ะ.

ENGLISH
- meaning: the whole line in natural English.
- tip: one or two short sentences in plain English, at most 25 words together, that help a learner say or use this exact line. Never suggest adding a word the line already has. Any Thai in it is in Sound Spelling, never Thai script.
- The tip gives what the card does not show: the moment to say it, a word to swap in, or a trap. It states a habit of Thai people only when the brief does.
- When the line holds a fixed example, such as a name, an age, a country or a time, the tip says to swap in your own.
- The reader knows no Thai, no Thai letters and no grammar. Never write about tones, vowels, verbs, classifiers, word order or endings such as "mid tone". One exception: you may say how the voice tells apart two words that a learner mixes up, such as mái and mâi. Say what to do: what to say, show, point at or listen for.
- Every Thai word in a tip has its English beside it, unless this line already explains it. It is spelled as in the lines, with the same hyphens.
- Plain English that a careful second-language reader follows: no idioms such as "touts" or "lose face". "Chili", "lane" and "note" (money) are the words we use.
- When a reply asks the learner to choose, the most useful tip is how to answer it.
- When the brief is a reaction, the tip says who not to say it to if that matters.

${wordMeaningRules}

${commonRules}`;

const wordInstructions = `You write one Thai word, or a few words that go together, for English speakers who build a phrase up step by step.

THE LINE
- Write exactly what the brief asks for and nothing around it. A Build-up step is a piece of the phrase it leads to, so its words, spelling and meanings are the same there. End it with * only when the brief asks for something a person would say to a stranger as it stands.
- Men and women say the same line, so write female only when the line needs "I": then line uses ผม and female is the same line with ฉัน or หนู.

ENGLISH
- meaning: a natural English meaning of the whole line, as short as the Thai.

${wordMeaningRules}

${commonRules}`;

const priceInstructions = `You write what Thai vendors say when they tell a customer a price, for a listening drill.

THE LINE
- Say the amount exactly once, as given, with at most a few natural words around it such as ทั้งหมด. Use no other number words.
- Keep the number words apart from บาท and every other word when you split the line into words.
- Full reading: every part of the number is spoken, with บาท after it. A leading "one" in hundreds and thousands is spoken as หนึ่ง, and may be left out only from 110 to 199.
- Short reading: the clipped street form. 100 is ร้อยนึง. 1,000 is พันนึง. For 120 to 190 and 1,200 to 1,900 drop the leading "one" and the last unit word, so 130 is ร้อยสาม and 1,300 is พันสาม. No other amount has a short form: say it in full, so 250 is สองร้อยห้าสิบ. Leave out บาท.
- Never write _ in the line.
- End with *. The line is a statement.
- Each ten is one word with the digit before it, and so is eleven. A digit after a ten, and a hundred or a thousand, is a word of its own.

WORD MEANINGS
- Give every word its meaning after a second =, in one to three plain English words, joined by _ as in how_much, and none for the closing *.
- A number word means its number in English letters, such as twenty, hundred or five.
${settledMeanings}

${commonRules}`;

const dishInstructions = `You write the sentence a customer shows or says to a street food vendor to order one dish.

THE ORDER
- Name the dish the way Thai menus and vendors name it, then the usual count and classifier for one portion unless the brief gives another count, then *.
- Start with the dish name, or with เอา when that is more natural. No other words, no changes to the recipe.
- Never write _ in the order.
- The order is a statement.

${commonRules}`;

const lineAnswer = `YOUR ANSWER
Write one JSON object and nothing else: { "line": "..." }`;

const phraseAnswer = `YOUR ANSWER
Write one JSON object and nothing else. Leave out "female" when both voices say the same line. "replies" holds as many as the brief asks for, or []:
{
  "meaning": "...",
  "tip": "...",
  "line": "...",
  "female": "...",
  "replies": [
    { "meaning": "...", "question": false, "line": "..." },
    { "meaning": "...", "question": true, "line": "..." }
  ]
}`;

const wordAnswer = `YOUR ANSWER
Write one JSON object and nothing else. Leave out "female" when both voices say the same line:
{ "meaning": "...", "line": "...", "female": "..." }`;

/** What a writing subagent reads before it writes an item of each kind (ADR-0009). */
export const writingRules = {
  phrase: `${phraseInstructions}\n\n${phraseAnswer}`,
  word: `${wordInstructions}\n\n${wordAnswer}`,
  price: `${priceInstructions}\n\n${lineAnswer}`,
  dish: `${dishInstructions}\n\n${lineAnswer}`,
} as const satisfies Readonly<Record<ItemKind, string>>;
