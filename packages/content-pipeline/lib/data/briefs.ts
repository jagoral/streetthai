import type { PhraseBrief } from "../phrase-brief.ts";

export const samplerBriefs: readonly PhraseBrief[] = [
  {
    id: "less-spicy",
    situation: "Ordering a dish at a street food stall",
    intent: "Ask for the dish less spicy.",
    sentence: "statement",
  },
  {
    id: "pay-by-scan",
    situation: "Paying at a market stall",
    intent: "Ask whether you can pay by scanning a QR code.",
    sentence: "question",
  },
  {
    id: "stop-here",
    situation: "In the back of a taxi, close to the destination",
    intent: "Ask the driver to pull over right here.",
    sentence: "statement",
  },
];
