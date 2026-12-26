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
 * The date shared by every page's "Last updated" and "Effective" meta line.
 */
export const legalTextDate = "26 Dec 2026";
