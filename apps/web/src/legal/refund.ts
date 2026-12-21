import { link, p, type LegalDocument } from "./legal-document.ts";
import { legalTextDate, merchantOfRecord, supportEmail } from "./seller.ts";

export { supportEmail };

/**
 * Paddle's buyer portal for receipts, invoices, and refund/withdrawal requests.
 */
export const paddleBuyerPortalUrl = "https://paddle.net";

/**
 * The paywall refund line (TOM-43), shown word for word as the Refund Policy summary.
 */
export const paywallRefundLine =
  "7-day refund, no questions asked. Your local consumer rights still apply.";

/**
 * Interim Refund Policy text (TOM-68 R2).
 */
export const refundPolicy: LegalDocument = {
  slug: "refund",
  title: "Refund Policy",
  lastUpdated: legalTextDate,
  effective: legalTextDate,
  summary: paywallRefundLine,
  sections: [
    {
      id: "seven-day-promise",
      title: "1. Our 7-day promise",
      blocks: [
        p(
          "Ask within 7 days of paying and we refund you in full, no questions asked. This is on top of your legal rights, not instead of them.",
        ),
      ],
    },
    {
      id: "who-refunds",
      title: "2. Who sells and refunds",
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
      title: "3. How to ask",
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
      title: "4. Your 14-day right to withdraw (EU and UK)",
      blocks: [
        p(
          "This is a separate legal right. The 7-day promise is extra. If you live in the EU or the UK, you may withdraw from a purchase within 14 days. If you asked us at checkout to start your plan straight away and agreed that this ends the right to withdraw, the right ends when the plan starts.",
        ),
      ],
    },
    {
      id: "plans",
      title: "5. Plans",
      blocks: [
        p(
          "The 90-Day Pass never renews. Monthly and Annual renew until you cancel in Settings, in one tap.",
        ),
      ],
    },
  ],
  contact: { title: "Questions about a refund?" },
};
