import { expect, test } from "vitest";
import type { LegalBlock, LegalDocument } from "../src/legal/legal-document.ts";
import { refundPolicy } from "../src/legal/refund.ts";
import { privacyPolicy } from "../src/legal/privacy.ts";
import { termsOfService } from "../src/legal/terms.ts";

const notSoldOrBuilt =
  /\bplans?\b|\bpro\b|annual|a year|early access|coming soon|google|offline|24 months|19\.99/i;

const notCollected =
  /plausible|push|pictures you|reminder email|synced|review history|across phones|your recording|record yourself|some practice audio|google|mozilla/i;

test.each([termsOfService, refundPolicy])(
  "the $title names nothing StreetThai does not sell or do today",
  (document) => {
    expect(documentText(document)).not.toMatch(notSoldOrBuilt);
  },
);

test("the Terms sell one monthly Thailand Pass with 7 free days, and say how to stop it", () => {
  const text = documentText(termsOfService);

  expect(text).toContain("The Thailand Pass costs $9.99 a month, tax included.");
  expect(text).toContain("A new account has 7 free days first.");
  expect(text).toContain("then $9.99 every month until you cancel");
  expect(text).toContain("You can cancel at any time in Settings, with one tap.");
  expect(text).toContain("To delete your account, email support@streetthai.app");
  expect(new Set(text.match(/\$\d+\.\d+/g))).toEqual(new Set(["$9.99"]));
  expect(text.match(/90-day/gi)).toHaveLength(2);
  expect(text).toContain("We no longer sell the 90-day Pass.");
});

test("the Privacy Policy names nothing StreetThai does not do today, and deletes accounts by email", () => {
  expect(documentText(privacyPolicy)).not.toMatch(notSoldOrBuilt);
  expect(JSON.stringify(privacyPolicy)).not.toMatch(notCollected);
  expect(documentText(privacyPolicy)).toContain(
    "To delete your account, email support@streetthai.app and ask us to delete it.",
  );
});

test("the Refund Policy keeps the 14-day right, the statement name and the consumer rights line", () => {
  const text = documentText(refundPolicy);

  expect(text).toContain("you may normally withdraw from a purchase within 14 days");
  expect(text).toContain("PADDLE.NET* STREETTHAI");
  expect(text).toContain("your local consumer rights still apply");
  expect(text).toContain("If you cancel in the free days, you pay nothing.");
});

test.each([termsOfService, refundPolicy, privacyPolicy])(
  "the $title numbers its sections in order",
  (document) => {
    expect(document.sections.map((section) => Number.parseInt(section.title, 10))).toEqual(
      document.sections.map((_, index) => index + 1),
    );
  },
);

function documentText(document: LegalDocument): string {
  return [
    document.summary,
    ...document.sections.flatMap((section) => [section.title, ...section.blocks.map(blockText)]),
  ].join("\n");
}

function blockText(block: LegalBlock): string {
  switch (block.kind) {
    case "paragraph":
      return block.text.map((run) => (typeof run === "string" ? run : run.text)).join("");
    case "subsection":
      return [block.title, ...block.blocks.map(blockText)].join("\n");
    case "table":
      return block.caption;
  }
}
