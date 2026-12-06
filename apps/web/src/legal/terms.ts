import { link, p, type LegalDocument } from "./legal-document.ts";
import { legalTextDate, merchantOfRecord, sellerLine } from "./seller.ts";

/**
 * Interim Terms of Service text (TOM-68 R2), with the Paddle prices from the TOM-43 paywall.
 */
export const termsOfService: LegalDocument = {
  slug: "terms",
  title: "Terms of Service",
  lastUpdated: legalTextDate,
  effective: legalTextDate,
  summary: `These terms cover using StreetThai and buying a plan. Payments go through Paddle, our merchant of record.`,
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
          "You can use the free parts of StreetThai without an account. What you save stays on your phone, so clearing your browser data or losing your phone removes it.",
        ),
      ],
    },
    {
      id: "your-account",
      title: "3. Your account",
      blocks: [
        p(
          "You sign in with Google or with a 6-digit code we email you. Keep access to that email address safe, because it is your key to the account. One account is for one person.",
        ),
      ],
    },
    {
      id: "plans-and-prices",
      title: "4. Plans and prices",
      blocks: [
        {
          kind: "subsection",
          id: "prices",
          title: "4.1 Prices",
          blocks: [
            p(
              "90-Day Pass $19.99 one time, never renews. Monthly $9.99/mo. Annual $59.99/yr. Prices include tax where it applies.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "renewal",
          title: "4.2 Renewal and cancelling",
          blocks: [
            p(
              "Monthly and Annual renew until you cancel in Settings, in one tap. You keep access until the end of the period you paid for. The 90-Day Pass ends after 90 days and never charges you again.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "who-sells",
          title: "4.3 Who sells",
          blocks: [
            p(
              `${merchantOfRecord} sells every plan as our merchant of record and handles payment, receipts and tax. Paddle's `,
              link("buyer terms", "https://www.paddle.com/legal/checkout-buyer-terms"),
              " also apply to your purchase.",
            ),
          ],
        },
      ],
    },
    {
      id: "free-trial",
      title: "5. Free trial",
      blocks: [p("One 7-day free trial per account, with no card needed.")],
    },
    {
      id: "refunds",
      title: "6. Refunds",
      blocks: [p("Our ", link("Refund Policy", "/refund"), " explains refunds.")],
    },
    {
      id: "fair-use",
      title: "7. Fair use",
      blocks: [
        p(
          "Use StreetThai for your own learning. Do not copy or resell its audio and lessons, break its security, or overload it with automated requests.",
        ),
      ],
    },
    {
      id: "audio-and-ai",
      title: "8. Audio, AI and Preview Audio",
      blocks: [
        p(
          "Audio made by a machine voice is badged Preview Audio. The audio and phrase cards stay ours or our licensors'. Machine-made content can be wrong, so check anything important, such as allergies, with a person.",
        ),
      ],
    },
    {
      id: "ending-your-account",
      title: "9. Ending your account",
      blocks: [
        p(
          "You can delete your account in Settings at any time. We may suspend an account that breaks these terms, and we tell you why by email.",
        ),
      ],
    },
    {
      id: "liability-law-and-changes",
      title: "10. Liability, governing law and changes",
      blocks: [
        p(
          "StreetThai is a learning aid. We are not liable for indirect losses, except where the law does not allow us to limit liability. Polish law governs these terms, but you keep the consumer protections of the country where you live. If we change these terms, we update the date above and email account holders before a change that affects them takes effect.",
        ),
      ],
    },
  ],
  contact: { title: "Questions about these terms?" },
};
