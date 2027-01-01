/**
 * English a Learner reads that makes a line one about health, medicine or danger. It is a word list, so
 * it catches what it names and nothing else. A line it catches without need gets a fact check that says
 * it claims nothing.
 */
export const safetyWords =
  /\b(?:medic\w*|pills?|tablets?|doses?|overdose\w*|drugs?|pharmac\w*|hospitals?|clinics?|doctors?|nurses?|ambulances?|first aid|emergenc\w*|police|danger\w*|insurance|licen[cs]es?|helmets?|brakes?|poison\w*|drown\w*|dizzy|faint\w*|fever\w*|pains?|painful|aches?|headaches?|hurts?|injur\w*|bleed\w*|blood|sick|ill|illness|unwell|vomit\w*|diarrh\w*|crash\w*|accidents?|1669|1155|191)\b/iu;

/** Thai that does the same, whatever the English says. */
export const safetyThai: readonly string[] = [
  "โรงพยาบาล",
  "รถพยาบาล",
  "ตำรวจ",
  "หมอ",
  "ฉุกเฉิน",
  "อันตราย",
  "ระวัง",
  "ช่วยด้วย",
  "เจ็บ",
  "ปวด",
  "ไข้",
  "กินยา",
  "ร้านยา",
  "มียา",
];

/** English a Learner reads that makes a line one about allergies. AI never approves one. */
export const allergyWords = /\ballerg\w*\b/iu;

/** What an official source says about a line on health, medicine or danger. */
export interface FactCheck {
  readonly id: string;
  /** The text the facts were checked in. Another text needs another check. */
  readonly textHash: string;
  readonly facts: readonly [CheckedFact, ...CheckedFact[]];
  readonly date: string;
}

export interface CheckedFact {
  readonly claim: string;
  /** The official page, or null when the line only names a thing and claims nothing about it. */
  readonly source: string | null;
}

/** The lines on health, medicine or danger that AI may approve, because their facts are checked. */
export const factChecks: readonly FactCheck[] = [
  {
    id: "what-do-you-do",
    textHash: "75f72e1aff06921835ea75ba99cfef14bdfc168ad553b62c9d4504bae21ca7f6",
    facts: [{ claim: "A reply says that somebody works as a nurse.", source: null }],
    date: "2026-12-25",
  },
  {
    id: "im-a-teacher",
    textHash: "b79893100373deeec45ef33e164e850bd3c124adad9dc874b57f6367aaf1bbfb",
    facts: [{ claim: "The tip gives the words for the jobs doctor and nurse.", source: null }],
    date: "2026-12-26",
  },
  {
    id: "im-a-nurse",
    textHash: "699df5a69b6f7e0f54982e4781744769a6741cb2404f1c00644d02c26b220416",
    facts: [{ claim: "The line only names the job nurse.", source: null }],
    date: "2026-12-26",
  },
  {
    id: "im-a-doctor",
    textHash: "37bbd6d67da6e5e34091fd904cccd5d47f8f3719df15c359fc31b5904f2146e0",
    facts: [{ claim: "The line only names the job doctor.", source: null }],
    date: "2026-12-26",
  },
  {
    id: "help-me",
    textHash: "25f6d946706a9bd2a44986b832eae631e1cf36683231120d140b5f7d7bd34c75",
    facts: [
      {
        claim: "The tip says how to call for help, and names no number, place or treatment.",
        source: null,
      },
    ],
    date: "2026-12-27",
  },
  {
    id: "dont-know-this-person",
    textHash: "e94a7348374cc4404dbe6ac9d237d3a83b3884fe9fe90cdd5ef1c62a13edfc03",
    facts: [
      {
        claim: "Somebody who is followed goes to the nearest people or to an open shop.",
        source: "https://rcmp.ca/en/bc/safety-tips/personal-safety/be-street-smart",
      },
      {
        claim: "Somebody in danger draws attention and shouts for help.",
        source: "https://travel.gc.ca/assistance/emergency-info/sexual-assault-abroad",
      },
    ],
    date: "2026-12-27",
  },
  {
    id: "to-hospital",
    textHash: "3417870688aaa89221479a8797e2884a337c7b6b9ff9fed969d2f31f517fe990",
    facts: [
      {
        claim: "The tip gives the words for the nearest hospital and says where its name goes.",
        source: null,
      },
    ],
    date: "2026-12-27",
  },
  {
    id: "call-an-ambulance",
    textHash: "59b6169c1ef20954e2af7d36cfd5260ede393521dfcafc19622a630bd779a18b",
    facts: [
      {
        claim: "The ambulance number in Thailand is 1669.",
        source: "https://www.gov.uk/foreign-travel-advice/thailand/getting-help",
      },
    ],
    date: "2026-12-27",
  },
  {
    id: "rent-a-scooter",
    textHash: "c0b2938ebdadf2a5fe15e1fc55d1c47ec5aa8c866ce5971c143bbc5ef0628eda",
    facts: [
      {
        claim:
          "Insurance may not pay without a valid licence: a Thai one, or your own together with an international permit.",
        source: "https://www.gov.uk/foreign-travel-advice/thailand/safety-and-security",
      },
      {
        claim: "Do not leave your passport as a guarantee with a rental shop.",
        source: "https://www.gov.uk/foreign-travel-advice/thailand/safety-and-security",
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "call-the-police",
    textHash: "ef98bfbd61b3241cde8caa5c60eacfe185a180fc33647e1ea5708dc27114cba5",
    facts: [
      {
        claim: "The police answer on 191 and the tourist police on 1155.",
        source: "https://www.gov.uk/foreign-travel-advice/thailand/getting-help",
      },
      {
        claim:
          "The tourist police on 1155 help in several languages, and their officers in English.",
        source:
          "https://thailand.go.th/public/issue-focus-detail/explore-thailand-worry-free-with-the-new-tourist-police-app",
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "have-a-helmet",
    textHash: "5869c290cb61286c500538e66e2c699bc494935a354e3cc12ac65b829a7ade99",
    facts: [
      {
        claim: "The tip says to ask for a helmet before you pay and to try it on. It names no law.",
        source: null,
      },
    ],
    date: "2026-12-27",
  },
  {
    id: "brakes-not-right",
    textHash: "79e0962d7c6a5d4b0d06f25f67fe258f7e987be4209f4b02ac1deef79ef0e329",
    facts: [
      {
        claim: "The tip says to test the brakes before you ride off, and claims nothing else.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "be-careful",
    textHash: "2602b5d27dcb2739c99b337dbf15899e1ef866b4cd9e2b5bf93767ba2144efc2",
    facts: [
      { claim: "The tip says how to name a danger, and claims nothing about one.", source: null },
    ],
    date: "2026-12-25",
  },
  {
    id: "dont-feel-well",
    textHash: "ab5f3460f95e07a6b1bca309139fd205e6659c504455453dc0eab6eb118f0c82",
    facts: [
      {
        claim: "The line says that somebody is ill. The tip tells it from the word for an injury.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "headache",
    textHash: "9256824b122b9e5ac53f0c1f00122a8ddee023a0d5fa671d349335529ff381f1",
    facts: [
      {
        claim:
          "The line names a headache. The tip tells two words for pain apart, and advises nothing.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "stomach-hurts",
    textHash: "77c17894ebddc1e3af698359c3db86de388ba7758f5f9679a805e85c9f12aa43",
    facts: [
      {
        claim:
          "The line names a stomach ache. The tip says to point to the place, and advises nothing.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "have-a-fever",
    textHash: "f5130a15b1fb994596efbda75e5cf8e965a75da3f96d980edfbf78a929bedf63",
    facts: [
      {
        claim:
          "The line names a fever. The tip says how to give a number of days, and advises nothing.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "it-hurts-here",
    textHash: "665036f15b3fc7d2bc282d5945e6e6617199f925e5c06f2c10d5466fa765e9a0",
    facts: [
      {
        claim: "The tip says to point at the place that hurts, and advises nothing.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "medicine-for-this",
    textHash: "79f6e7a819797358845a11d88c43cb3d406377b368bb36f3a2ba1498b1c3847a",
    facts: [
      {
        claim:
          "The line asks for medicine and names none, and the tip names a headache only to say it in Thai. A reply says to see a doctor.",
        source: null,
      },
    ],
    date: "2026-12-27",
  },
  {
    id: "fell-off-scooter",
    textHash: "c321f662ef741d4a379c1a01ff18598b1be9e285b7931bd1ce2f8186c6cd6c49",
    facts: [
      {
        claim:
          "The tip tells a bike that fell over from a crash with another vehicle, and advises nothing.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "go-lighter",
    textHash: "1c798f1f6a42e060653c60275323d672d833be02f52e646496e627844e04a66f",
    facts: [
      { claim: "The line asks a partner to use less force, and claims nothing.", source: null },
    ],
    date: "2026-12-25",
  },
  {
    id: "leg-hurts",
    textHash: "bb66fd009bc045f3c02d0ed443e2272ea664d9c1df77736aa59b085fc90f0e68",
    facts: [
      {
        claim: "The line names a leg that hurts. The tip gives two other parts of the body.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "worn-out",
    textHash: "611a7efb0d7c7e370d73bc49377d56d2d9328f9225e114f5a88ae7cb8394008c",
    facts: [{ claim: "The tip tells tired from ill, and advises nothing.", source: null }],
    date: "2026-12-25",
  },
  {
    id: "what-a-pity",
    textHash: "0d510e864b5e8970f6308a1f0984603e14b967e0b8578493f109c51ccd968e48",
    facts: [
      {
        claim: "The tip says not to use the line when somebody is ill or hurt, and claims nothing.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "word-pillow",
    textHash: "f11b1ca67831f0b20ded2fdb563c838e5d7485981981ef93d35d5ebb39e0a989",
    facts: [
      {
        claim: "The word names a pillow. Its Thai only has the letters of doctor in it.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "getting-off-here",
    textHash: "9f28c98f8b6479b44a0274a91a6e4d96366edaf6be9187662778a23345a1a2c4",
    facts: [{ claim: "A reply asks the passenger to mind the step.", source: null }],
    date: "2026-12-25",
  },
  {
    id: "get-well-soon",
    textHash: "13b8d88f3b10c9221acce606c802b5b8e936344df1a8389520b5bbe17f39cfcf",
    facts: [
      {
        claim:
          "The line wishes somebody well, and the tip explains one word. Neither says anything about an illness.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "word-doctor",
    textHash: "eaa75b6513faef9ad03d355815a59e9b9fe9ba5ffb2182924339398124ce4554",
    facts: [{ claim: "The word names a job.", source: null }],
    date: "2026-12-25",
  },
  {
    id: "word-nurse",
    textHash: "00c59abbdef29f4bedf9f1e56dc5c69ce85c2f4d4560826f2161e2560d8f88be",
    facts: [{ claim: "The word names a job.", source: null }],
    date: "2026-12-25",
  },
  {
    id: "didnt-mean-to",
    textHash: "c251d80110d678d196182936d44eb5245e8ee8fc5a44750f3d27b3a3b8d903b1",
    facts: [
      {
        claim:
          "The tip calls a spilled drink a small accident, and says nothing about anybody hurt.",
        source: null,
      },
    ],
    date: "2026-12-25",
  },
  {
    id: "softer-please",
    textHash: "1e72b0a14bcfdbe0e9f029dede71216d08b858ef7431d1149376bf7b889ee3c2",
    facts: [
      {
        claim:
          "The line asks for less force in a massage. Neither it nor the tip says what a massage does or for whom it is safe.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "harder-please",
    textHash: "1952001dc0ae014347c44a23978bec9ba1034c874a587986d240934e12f7877e",
    facts: [
      {
        claim:
          "The line asks for more force in a massage. Neither it nor the tip says what a massage does or for whom it is safe.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "please-stop",
    textHash: "81fa42b9e157840778d5203e73c757e2b87c3478eb2873b67d3e38abd9f14c66",
    facts: [
      {
        claim:
          "The line asks somebody to stop, and the tip how to end a massage. Neither says anything about health.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "that-hurts",
    textHash: "1706ae15c3e687a5f060e8565cdc260e0dc06e5cc36f5088b01c49ee51697424",
    facts: [
      {
        claim:
          "The line says that something hurts now, and the tip how to show the place. Neither says why it hurts or what to do about it.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "my-friend-is-ill",
    textHash: "4abc96b6a205093d597022f2d73644041d3cca26ff3ebda5cc11a08f477f167b",
    facts: [
      {
        claim:
          "The line says that a friend is not well, the tip how to say it of a child or a partner, and the replies only ask what is wrong and since when. Nothing names an illness, a cause or a medicine, and nothing says what to do.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "word-pharmacy",
    textHash: "256f33553f72e12bc3195584f40f12414c79a0f3cf0e4d52791f3006250a93a1",
    facts: [
      {
        claim: "The word names a place, a pharmacy. It says nothing about medicine.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "word-hospital",
    textHash: "1c83ebeddb82d957bbbc88596b458cd2f29bf8546ddb7acf56bcd66a5596be97",
    facts: [
      { claim: "The word names a place, a hospital. It says nothing about health.", source: null },
    ],
    date: "2026-12-26",
  },
  {
    id: "word-police-station",
    textHash: "f5cdbb21ab79f4d3662a70b8caf5296526818b936627fa5a8409ce141a4a78c7",
    facts: [
      {
        claim:
          "The word names a place, a police station. It says nothing about danger or what to do.",
        source: null,
      },
    ],
    date: "2026-12-26",
  },
  {
    id: "another-pillow",
    textHash: "215382a3a8c366ccdb0616f5c2d417e668dbae368dc166b8b916ff5a93bec735",
    facts: [
      {
        claim:
          "The line asks for a pillow. The Thai word for pillow begins with the letters of the word for doctor, and the line says nothing about health.",
        source: null,
      },
    ],
    date: "2026-12-27",
  },
  {
    id: "word-hurts",
    textHash: "0282746511159a84125b75f7526b687f5f48268362c02e3b9f158a18491ba242",
    facts: [
      {
        claim:
          "The word says that something hurts. It names no cause, no illness and nothing to do about it.",
        source: null,
      },
    ],
    date: "2027-01-01",
  },
  {
    id: "core-hurts-a-lot",
    textHash: "71575c2891c75f71389e17a6b25a4fe5471fd1c5aa1381578a9052717c1cf518",
    facts: [
      {
        claim: "The line says how much something hurts, and nothing about why or what to do.",
        source: null,
      },
    ],
    date: "2027-01-01",
  },
  {
    id: "core-doesnt-hurt",
    textHash: "4964b0c22638b381cb5aac05e967848b0c0de569206939e44c1d6240c9358aef",
    facts: [
      {
        claim:
          "The line says that something does not hurt, and nothing about whether somebody is well.",
        source: null,
      },
    ],
    date: "2027-01-01",
  },
];
