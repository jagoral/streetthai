import { legalTitles, link, p, type LegalDocument } from "./legal-document.ts";
import { legalTextDate, merchantOfRecord, sellerLine, supportEmail } from "./seller.ts";

/**
 * Interim Terms of Service text (TOM-68 R2), with the one offer decided in TOM-203.
 */
export const termsOfService: LegalDocument = {
  slug: "terms",
  title: legalTitles.terms,
  lastUpdated: legalTextDate,
  effective: legalTextDate,
  summary: `These terms cover using StreetThai and the Thailand Pass, a monthly subscription. Payments go through Paddle, our merchant of record.`,
  sections: [
    {
      id: "who-we-are",
      title: "1. Who we are",
      blocks: [
        p(`StreetThai is run by ${sellerLine}. By using StreetThai you agree to these terms.`),
      ],
    },
    {
      id: "without-an-account",
      title: "2. Using StreetThai without an account",
      blocks: [
        p(
          "You can use the free parts of StreetThai without an account. What you save stays on your device, so clearing your browser data or losing your device removes it. Safari can also remove it after seven days without a visit.",
        ),
      ],
    },
    {
      id: "your-account",
      title: "3. Your account",
      blocks: [
        p(
          "You sign in with a 6-digit code we email you. Keep access to that email address safe, because it is your key to the account. One account is for one person.",
        ),
      ],
    },
    {
      id: "thailand-pass",
      title: "4. Thailand Pass",
      blocks: [
        {
          kind: "subsection",
          id: "price",
          title: "4.1 Price",
          blocks: [
            p(
              "The Thailand Pass costs $9.99 a month, tax included. A new account has 7 free days first. You give a card or PayPal at the start, and you pay $0 on that day.",
            ),
            p(
              "At the end of the free days, the first $9.99 is taken, and then $9.99 every month until you cancel. We remind you by email two days before the first payment. An account that had a Pass before has no free days, so its first payment is taken at once.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "cancel",
          title: "4.2 How to cancel",
          blocks: [
            p(
              "You can cancel at any time in Settings, with one tap. If you cancel in the free days, you pay nothing, and everything stays open until they end. If you cancel later, no more payments are taken, and everything stays open to the end of the month that you paid for.",
            ),
            p(
              "If a payment does not go through, everything that needs the Thailand Pass closes until it is paid. Paddle tries again for up to 30 days. If it does not go through, the Thailand Pass ends by itself, and you owe nothing.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "price-changes",
          title: "4.3 If the price changes",
          blocks: [
            p(
              "We tell you by email at least 30 days before a new price counts for you. You can cancel before then.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "earlier-pass",
          title: "4.4 A 90-day Pass from before",
          blocks: [
            p(
              "We no longer sell the 90-day Pass. One that you already have runs to its end and does not renew.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "who-sells",
          title: "4.5 Who sells",
          blocks: [
            p(
              `${merchantOfRecord} sells the Thailand Pass as our merchant of record and handles payment, receipts and tax. Paddle's `,
              link("buyer terms", "https://www.paddle.com/legal/checkout-buyer-terms"),
              " also apply to your purchase.",
            ),
          ],
        },
      ],
    },
    {
      id: "refunds",
      title: "5. Refunds",
      blocks: [p("Our ", link("Refund Policy", "/refund"), " explains refunds.")],
    },
    {
      id: "fair-use",
      title: "6. Fair use",
      blocks: [
        p(
          "Use StreetThai for your own learning. Do not copy or resell its audio and lessons, break its security, or overload it with automated requests.",
        ),
      ],
    },
    {
      id: "audio-and-ai",
      title: "7. Audio and AI",
      blocks: [
        p(
          'Audio made by an AI voice is marked "AI voice" in the app. The audio and phrase cards stay ours or our licensors\'. Machine-made content can be wrong, so check anything important, such as allergies, with a person.',
        ),
      ],
    },
    {
      id: "ending-your-account",
      title: "8. Ending your account",
      blocks: [
        p(
          `To delete your account, email ${supportEmail} and ask us to delete it. We may suspend an account that breaks these terms, and we tell you why by email.`,
        ),
      ],
    },
    {
      id: "liability-law-and-changes",
      title: "9. Liability, governing law and changes",
      blocks: [
        p(
          "StreetThai is a learning aid. We are not liable for indirect losses, except where the law does not allow us to limit liability. Polish law governs these terms, but you keep the consumer protections of the country where you live. If we change these terms, we update the date above and email account holders before a change that affects them takes effect.",
        ),
      ],
    },
  ],
  contact: { title: "Questions about these terms?" },
};
