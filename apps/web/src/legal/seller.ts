/**
 * The seller named in the Terms, the contact blocks and every legal footer (TOM-68 Q2).
 */
export const seller = {
  name: "Tomasz Góral",
  taxId: "VAT ID PL8971868509",
  address: "Vespucciego 27/2, 51-504 Wrocław, Poland",
} as const;

/**
 * The public support address; Cloudflare Email Routing forwards it to the owner's inbox.
 */
export const supportEmail = "support@streetthai.app";

/**
 * Paddle's legal entity, the merchant of record for every purchase.
 */
export const merchantOfRecord = "Paddle.com Market Ltd";

/**
 * Seller name, tax ID and address on one line.
 */
export const sellerLine = `${seller.name}, ${seller.taxId}, ${seller.address}`;

/**
 * The date of the Terms and of the Refund Policy. Whoever buys a Thailand Pass agrees to the Terms of this date, and it
 * is stored with the Pass, so it changes only with their text.
 */
export const legalTextDate = "28 Dec 2026";

/** The date of the Privacy Policy. */
export const privacyTextDate = "3 Jan 2027";
