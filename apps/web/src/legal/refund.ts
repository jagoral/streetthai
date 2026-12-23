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
export const paywallRefundLine = "Your local consumer rights still apply.";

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
          "If you live in the EU or the UK, you may withdraw from a purchase within 14 days. If you asked us at checkout to start your plan straight away and agreed that this ends the right to withdraw, the right ends when the plan starts.",
        ),
      ],
    },
    {
      id: "plans",
      title: "4. Plans",
      blocks: [
        p(
          "The 90-Day Pass never renews. Monthly and Annual renew until you cancel in Settings, in one tap.",
        ),
      ],
    },
  ],
  contact: { title: "Questions about a refund?" },
};
