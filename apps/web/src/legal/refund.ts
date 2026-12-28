import { legalTitles, link, p, type LegalDocument } from "./legal-document.ts";
import { legalTextDate, merchantOfRecord, supportEmail } from "./seller.ts";

export { supportEmail };

/**
 * Paddle's buyer portal for receipts, invoices, and refund/withdrawal requests.
 */
export const paddleBuyerPortalUrl = "https://paddle.net";

/** The words of the offer that lead to the Refund Policy, which begins with them too. */
export const rightsStillApply = "your local consumer rights still apply";

/**
 * Interim Refund Policy text (TOM-68 R2).
 */
export const refundPolicy: LegalDocument = {
  slug: "refund",
  title: legalTitles.refund,
  lastUpdated: legalTextDate,
  effective: legalTextDate,
  summary: `If you cancel in the free days, you pay nothing. If a payment is taken after you cancelled, we give it back without being asked. For any other payment we do not promise a refund, but ${rightsStillApply}, and you can write to ${supportEmail}.`,
  sections: [
    {
      id: "who-refunds",
      title: "1. Who sells and refunds",
      blocks: [
        p(
          `${merchantOfRecord} sells StreetThai as our merchant of record. Paddle issues your receipt and sends refunds under its `,
          link("refund policy", "https://www.paddle.com/legal/refund-policy"),
          ".",
        ),
      ],
    },
    {
      id: "how-to-ask",
      title: "2. How to ask",
      blocks: [
        p(
          `Email ${supportEmail}, or use `,
          link("paddle.net", "https://paddle.net"),
          " with your receipt email. The charge shows on your statement as PADDLE.NET* STREETTHAI.",
        ),
      ],
    },
    {
      id: "right-to-withdraw",
      title: "3. Your 14-day right to withdraw (EU and UK)",
      blocks: [
        p(
          "If you live in the EU or the UK, you may normally withdraw from a purchase within 14 days. The Thailand Pass opens everything at once. If you asked us for that before you gave your card, and agreed that it ends the right to withdraw, the right ends when the Thailand Pass starts. You can still cancel in the free days, and then you pay nothing.",
        ),
      ],
    },
    {
      id: "thailand-pass",
      title: "4. Thailand Pass",
      blocks: [
        p(
          "A new account has 7 free days. If you cancel in these days, nothing is taken. After that, the Thailand Pass costs $9.99 a month until you cancel. When you cancel later, no more payments are taken, and everything stays open to the end of the month that you paid for. We do not promise a refund for the days that are left.",
        ),
        p(
          "If a payment is taken after you cancelled or after we deleted your account, we give it back without being asked.",
        ),
        p("A 90-day Pass that you bought before ends after its 90 days. It does not renew."),
      ],
    },
  ],
  contact: { title: "Questions about a refund?" },
};
