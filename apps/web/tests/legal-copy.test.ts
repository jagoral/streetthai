import { expect, test } from "vitest";
import type { LegalBlock, LegalDocument } from "../src/legal/legal-document.ts";
import { refundPolicy } from "../src/legal/refund.ts";
import { privacyPolicy } from "../src/legal/privacy.ts";
import { termsOfService } from "../src/legal/terms.ts";

const notSoldOrBuilt =
  /\bplans?\b|\bpro\b|monthly|annual|subscription|early access|coming soon|trial|google|one[ -]tap|in settings|offline|24 months|7-day/i;

const notCollected =
  /plausible|push|pictures you|reminder email|synced|review history|across phones|your recording|record yourself|some practice audio|google|mozilla/i;

test.each([termsOfService, refundPolicy])(
  "the $title names nothing StreetThai does not sell or do today",
  (document) => {
    expect(documentText(document)).not.toMatch(notSoldOrBuilt);
  },
);

test("the Terms sell one 90-Day Thailand Pass, once, without renewal, and delete accounts by email", () => {
  const text = documentText(termsOfService);

  expect(text).toContain("The 90-Day Thailand Pass costs $19.99 once, tax included.");
  expect(text).toContain("It never renews");
  expect(text).toContain("To delete your account, email support@streetthai.app");
  expect(text.match(/\$\d+\.\d+/g)).toEqual(["$19.99"]);
  expect(text.match(/(?<!90-Day )Thailand Pass|90-Day Pass/g)).toBeNull();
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

  expect(text).toContain("you may withdraw from a purchase within 14 days");
  expect(text).toContain("PADDLE.NET* STREETTHAI");
  expect(text).toContain("Your local consumer rights still apply.");
  expect(text).toContain("It never renews.");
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
