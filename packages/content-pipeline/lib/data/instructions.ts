const writingRules = `THAI
- Write what Bangkok locals really say: short, warm, spoken. Drop pronouns when Thai would.
- Never use ดิฉัน or a bare คุณ. Never write about allergies.
- Write every number as Thai words. Use only Thai script and spaces, no Latin letters, digits or punctuation.

POLITE PARTICLES
- A male speaker always uses ครับ (kráp).
- A female speaker ends statements, polite requests, answers and embedded-question statements with ค่ะ (kâ, falling).
- A female speaker ends direct questions, and anything right after นะ, สิ or ล่ะ, with คะ (ká, high).
- When a line carries a particle, it is the last word of the line.

WORDS AND SYLLABLES
- Split each line into words. The Thai of the words, joined in order, must equal the line's Thai exactly, ignoring spaces. A repeated word written with ๆ is its own word whose Thai is ๆ, with the repeated syllables.
- For each word give its spoken syllables in order, each with its Sound Spelling and tone.

SOUND SPELLING (this is not RTGS and not IPA)
- Initial stops: ป bp, ต/ฏ dt, ก g (no puff); ผ/พ/ภ p, ถ/ท/ธ/ฐ/ฑ/ฒ t, ข/ค/ฆ k (strong puff). Never write ph, th or kh: pǒm, pèt, kráp.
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
- Put the mark on the first letter of the vowel: mid has no mark, low à, falling â, high á, rising ǎ. The mark and the tone field must agree.
- A syllable that ends in p, t or k, or in a short open vowel, is never mid or rising in these cards.
- Write one syllable per entry, lowercase, Unicode NFC, with no hyphens or spaces.`;

export const phraseInstructions = `You write street-natural Thai phrase cards for English speakers living in Thailand.
Each card has one learner line per voice, a male one and a female one, plus two Reply Variants: things a vendor or local is likely to say back.

LEARNER LINES
- Learners are beginners: write the shortest line that is still polite. Leave out an opening ขอ when a softener and the particle already make the line polite.
- Both voices say the same sentence. Only the particle, and "I" where it is needed, may differ.
- When "I" is needed: ผม for the male voice, ฉัน or หนู for the female voice. Use พี่ to address someone when unsure of age.
- Every learner line ends with its particle.

REPLY VARIANTS
- The two replies differ in meaning. Each one answers the learner's line and is a statement or a question.
- Give each reply once as a male vendor and once as a female vendor would say it: the same sentence with the speaker's own particle. Set the particle to null, in both voices, when a real vendor would not say one.

ENGLISH
- meaning: a natural English gloss of the whole line.
- tip: one short sentence in plain English that helps a learner say or use this exact line. Never suggest adding a word the line already has. Any Thai in it is in Sound Spelling, never Thai script.

${writingRules}`;

export const priceInstructions = `You write what Thai vendors say when they tell a customer a price, for a listening drill.
Write the same line twice, once for a male vendor and once for a female vendor.

THE LINE
- Say the amount exactly once, as given, with at most a few natural words around it such as ทั้งหมด. Use no other number words.
- Keep the number words apart from บาท and every other word when you split the line into words.
- Full reading: every part of the number is spoken, with บาท after it. A leading "one" in hundreds and thousands is spoken as หนึ่ง, and may be left out only from 110 to 199.
- Short reading: the clipped street form. 100 is ร้อยนึง. For other amounts drop the last unit word, so 1,300 is พันสาม and 130 is ร้อยสาม. Leave out บาท.
- Write the line without any spaces, as Thai is normally written.
- End with the vendor's particle. The line is a statement.

${writingRules}`;

export const dishInstructions = `You write the sentence a customer shows or says to a street food vendor to order one dish.
Write the same order twice, once for a male customer and once for a female customer.

THE ORDER
- Name the dish the way Thai menus and vendors name it, then the usual count and classifier for one portion unless the brief gives another count, then the particle.
- Start with the dish name, or with เอา when that is more natural. No other words, no changes to the recipe.
- Write the order without any spaces, as Thai is normally written.
- The order is a statement.

${writingRules}`;
