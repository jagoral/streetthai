import { link, p, type LegalDocument } from "./legal-document.ts";
import { legalTextDate, merchantOfRecord, sellerLine } from "./seller.ts";

/**
 * Interim Privacy Policy text (TOM-68 R2), drafted from Product Vision 04 and ADR-0007/0008.
 */
export const privacyPolicy: LegalDocument = {
  slug: "privacy",
  title: "Privacy Policy",
  lastUpdated: legalTextDate,
  effective: legalTextDate,
  summary:
    "We collect only what the app needs to teach you and to take payment. Your recordings stay on your phone. We never sell your data.",
  sections: [
    {
      id: "who-we-are",
      title: "1. Who we are",
      blocks: [
        p(
          `StreetThai is run by ${sellerLine}. We decide how your data is used, so we are the controller under the GDPR, the UK GDPR and the Thai PDPA.`,
        ),
      ],
    },
    {
      id: "what-we-collect",
      title: "2. What we collect",
      blocks: [
        {
          kind: "subsection",
          id: "without-an-account",
          title: "2.1 Without an account",
          blocks: [
            p(
              "Your progress, saved phrases, settings and food choices stay on your phone. We count page visits without cookies and without personal IDs.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "when-you-sign-in-or-pay",
          title: "2.2 When you sign in or pay",
          blocks: [
            p(
              "Your email address, an account ID, your sign-in sessions, your settings, your review history and your plan. If you sign in with Google, Google tells us your account ID, name and email address. Paddle collects your payment details; we never see your card.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "when-you-write-to-us",
          title: "2.3 When you write to us",
          blocks: [p("Your email address and what you write, so we can answer you.")],
        },
      ],
    },
    {
      id: "how-we-use-it",
      title: "3. How we use it and why",
      blocks: [
        p(
          "To sign you in, keep your progress across phones, send sign-in codes, and check which plan you have. We do this to provide the service you asked for (GDPR Art. 6(1)(b)).",
        ),
        p(
          "To count page visits and keep the service secure, using short-lived server logs. We do this because we have a legitimate interest in a working, safe service (Art. 6(1)(f)).",
        ),
        p(
          "To send push reminders and reminder emails, only after you turn them on (Art. 6(1)(a)). You can turn them off at any time. We use no advertising trackers and never sell your data.",
        ),
        p(
          "You need an email address to create an account; everything else is optional. We make no decisions about you by automated means alone.",
        ),
      ],
    },
    {
      id: "who-helps-us",
      title: "4. Who helps us run StreetThai",
      blocks: [
        p(
          `Railway, Neon, Resend, Cloudflare and Plausible process data for us under written contracts. ${merchantOfRecord}, Google, Apple and Mozilla are independent controllers with their own policies.`,
        ),
        {
          kind: "table",
          id: "processors",
          caption: "Who processes your data",
          columns: ["Name", "Purpose", "Data", "Location", "Transfer safeguard", "Link"],
          rows: [
            [
              ["Railway"],
              ["Hosts the app and its server"],
              ["IP address, request logs"],
              ["EU (Netherlands)"],
              ["DPF, SCCs"],
              [link("Policy", "https://railway.com/legal/privacy")],
            ],
            [
              ["Neon"],
              ["Stores accounts and synced progress"],
              ["Email, account ID, sessions, settings, review history"],
              ["EU (Frankfurt)"],
              ["DPF, SCCs"],
              [link("Policy", "https://neon.com/privacy-policy")],
            ],
            [
              ["Resend"],
              ["Sends sign-in codes and reminder emails you turn on"],
              ["Email address"],
              ["EU (Ireland)"],
              ["DPF, SCCs"],
              [link("Policy", "https://resend.com/legal/privacy-policy")],
            ],
            [
              ["Cloudflare"],
              ["Network, security and forwarding support email"],
              ["IP address, requests, emails to support"],
              ["Global network"],
              ["DPF, SCCs"],
              [link("Policy", "https://www.cloudflare.com/privacypolicy/")],
            ],
            [
              ["Plausible"],
              ["Page counts, no cookies"],
              ["Page visits, no personal IDs"],
              ["EU (Estonia, Germany)"],
              ["Stays in the EU"],
              [link("Policy", "https://plausible.io/privacy")],
            ],
            [
              ["Paddle"],
              ["Payments, receipts and VAT (independent controller)"],
              ["Name, email, billing country, payment details"],
              ["UK"],
              ["UK adequacy"],
              [link("Policy", "https://www.paddle.com/legal/privacy")],
            ],
            [
              ["Google"],
              ["Sign in with Google (independent controller)"],
              ["Account ID, name, email"],
              ["Global"],
              ["DPF, SCCs"],
              [link("Policy", "https://policies.google.com/privacy")],
            ],
            [
              ["Apple, Google, Mozilla"],
              ["Deliver push reminders you turn on (independent controllers)"],
              ["Push token and an encrypted message with no lesson text"],
              ["Global"],
              ["DPF, SCCs"],
              [
                link("Apple", "https://www.apple.com/legal/privacy/"),
                ", ",
                link("Google", "https://policies.google.com/privacy"),
                ", ",
                link("Mozilla", "https://www.mozilla.org/privacy/"),
              ],
            ],
          ],
        },
      ],
    },
    {
      id: "ai-voices-and-recordings",
      title: "5. AI, voices and your recordings",
      blocks: [
        p(
          "Some practice audio is made ahead of time by a machine voice and is badged Preview Audio in the app. No data about you is sent to make it. When you record yourself, the recording and the pitch comparison stay on your phone and are never uploaded. If we add AI help that uses what you type, we add the provider to the table above before it goes live.",
        ),
      ],
    },
    {
      id: "how-long-we-keep-it",
      title: "6. How long we keep it",
      blocks: [
        p(
          "We keep your account until you delete it. If you do not sign in for 24 months, we email you and delete the account 30 days later. Deleting your account removes it from our database at once; our database backups expire within 7 days. Server logs are kept only for a short time. Paddle keeps payment records as tax law requires.",
        ),
      ],
    },
    {
      id: "your-rights",
      title: "7. Your rights",
      blocks: [
        p(
          "You can ask to see, correct, export or delete your data, restrict or object to how we use it, and withdraw a consent you gave. You can delete your account in Settings at any time. We answer requests within one month.",
        ),
      ],
    },
    {
      id: "transfers",
      title: "8. Transfers outside the EU and Thailand",
      blocks: [
        p(
          "Where data leaves the EU or Thailand, we rely on the safeguard named in the table above. In plain words: SCCs are standard contract terms the EU approves, the DPF is the EU-US Data Privacy Framework, and UK adequacy means the EU has decided UK law protects data to the same level. We will name our UK representative here once appointed.",
        ),
      ],
    },
    {
      id: "complaints",
      title: "9. Complaints",
      blocks: [
        p(
          "Write to us first. You can also complain to the Polish regulator (",
          link("UODO", "https://uodo.gov.pl/en"),
          "), the Thai regulator (",
          link("PDPC", "https://www.pdpc.or.th/"),
          ") or the regulator where you live.",
        ),
      ],
    },
  ],
  contact: {
    title: "Questions about this policy?",
    note: 'Data protection requests: the same address, subject "Privacy request".',
  },
};
