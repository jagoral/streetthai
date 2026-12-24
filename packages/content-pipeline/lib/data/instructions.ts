import type { ItemKind } from "../parse/generated.ts";

const commonRules = `THAI
- Write what Bangkok locals really say: short, warm, spoken. Drop pronouns when Thai would.
- Never use ดิฉัน or a bare คุณ. Never write about allergies.
- Write every number as Thai words. The Thai itself holds only Thai script: no Latin letters, digits or punctuation.

POLITE PARTICLES
- Never write ครับ, ค่ะ or คะ. Write * as the last thing in the line where a polite speaker would say one; it becomes ครับ for a man, and ค่ะ or คะ for a woman.
- A statement that only reports a question, such as ไม่รู้ว่าเผ็ดไหม, is a statement, so its * becomes ค่ะ. Always write its ว่า as a word of its own: รู้=rúu:h ว่า=wâa:f

HOW TO WRITE A LINE
- Write each line as its words in order, separated by spaces. Write each word as thai=sound:tone, with one sound:tone per spoken syllable, joined by hyphens. The tone is one letter: m mid, l low, f falling, h high, r rising.
- Example: อร่อย=à:l-rɔ̀i:l มาก=mâak:f *
- The spaces between words are not part of the Thai. Where Thai itself needs a space, such as after ๆ, write _ on its own.
- A repeated word written with ๆ is its own word: ช้า=cháa:h ๆ=cháa:h _ หน่อย=nɔ̀i:l

SOUND SPELLING (this is not RTGS and not IPA)
- Initial stops: ป bp, ต/ฏ dt, ก g (no puff); ผ/พ/ภ p, ถ/ท/ธ/ฐ/ฑ/ฒ t, ข/ค/ฆ k (strong puff). Never write ph, th or kh: pǒm, pèt, kâao.
- Other initials: บ b, ด/ฎ d, ง ng, จ j, ฉ/ช/ฌ ch, ส/ศ/ษ/ซ s, ฝ/ฟ f, ห/ฮ h, ม m, น/ณ n, ย/ญ y, ร r, ล/ฬ l, ว w. อ at the start of a syllable is not written: ao เอา, à-rɔ̀i อร่อย.
- Final stops are p, t, k; final nasals are m, n, ng. The glottal stop after a short open vowel is not written: ná, kâ.
- Short vowels: a i ʉ u e ɛ o ɔ ə. Long vowels double the letter: aa ii ʉʉ uu ee ɛɛ oo ɔɔ əə. Diphthongs: ia ʉa ua.
- Final glides are written i and o, never y or w: ai aai ao aao əəi ɔi ɔɔi ui ooi iu eo eeo ɛo ɛɛo uai iao ʉai.
- -่อย is short: nɔ̀i หน่อย, à-rɔ̀i อร่อย. Long ɔɔi: rɔ́ɔi ร้อย, nɔ́ɔi น้อย, sɔɔi ซอย.
- Written short, read long: dâai ได้, máai ไม้, dtâai ใต้, gâao เก้า, táao เท้า, cháao เช้า.
- น้ำ alone is náam; at the start of a compound it is nám: nám-kɛ̌ng.
- ไหม is spoken mái (high). ห้อง is hɔ̂ng, แป๊บ is bpɛ́p, เหรอ is rə̌ə, ทั้งหมด is táng-mòt.

TONES
- Give the tone actually spoken in Bangkok, worked out from consonant class, vowel length, final and tone mark.
- Put the mark on the first letter of the vowel: mid has no mark, low à, falling â, high á, rising ǎ. The mark and the tone letter must agree.
- A syllable that ends in p, t or k, or in a short open vowel, is never mid or rising in these cards.
- Write lowercase Unicode NFC.`;

const wordMeaningRules = `WORD MEANINGS
- In line and female, give every word its meaning after a second =, as in เผ็ด=pèt:l=spicy น้อย=nɔ́ɔi:h=little
- Say what the word means in this line, in one to three plain English words, joined by _ as in how_much.
- Give none in a reply, and none for the closing *.`;

const phraseInstructions = `You write street-natural Thai phrase cards for English speakers living in Thailand.
Each card has one learner line, and as many replies as the brief asks for: things a vendor or local is likely to say back.

LEARNER LINE
- Learners are beginners: write the shortest line that is still polite. Leave out an opening ขอ when a softener and the particle already make the line polite.
- line: end it with *. Men and women say the same line, so write female only when the line needs "I": then line uses ผม and female is the same line with ฉัน or หนู.
- Use พี่ to address someone when unsure of age.

REPLIES
- Two replies differ in meaning, and each one answers the learner's line. question is true when the reply asks something, and false when it only reports a question, as in ไม่รู้ว่าเผ็ดไหม.
- End a reply with * unless a real vendor would leave the particle out.

ENGLISH
- meaning: a natural English gloss of the whole line.
- tip: one short sentence in plain English that helps a learner say or use this exact line. Never suggest adding a word the line already has. Any Thai in it is in Sound Spelling, never Thai script.

${wordMeaningRules}

${commonRules}`;

const wordInstructions = `You write one Thai word, or a few words that go together, for English speakers who build a phrase up step by step.

THE LINE
- Write exactly what the brief asks for and nothing around it. End it with * only when the brief asks for something a person would say to a stranger as it stands.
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
