import { legalTitles, link, p, type LegalDocument } from "./legal-document.ts";
import { legalTextDate, merchantOfRecord, sellerLine, supportEmail } from "./seller.ts";

/**
 * Interim Privacy Policy text (TOM-68 R2), drafted from Product Vision 04 and ADR-0007/0008.
 */
export const privacyPolicy: LegalDocument = {
  slug: "privacy",
  title: legalTitles.privacy,
  lastUpdated: legalTextDate,
  effective: legalTextDate,
  summary:
    "We collect only what the app needs to teach you and to take payment. The app does not record you. We never sell your data.",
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
              "What you do in the app stays on your device: your saved phrases, the phrases you have opened, your settings, your place in each Topic, the days on which you heard a phrase, the answers you missed, your last talk at the drinks stall with the lines you have chosen there, and the name, country and work you give in the first conversation. Clearing your browser data removes it, and Safari can remove it after seven days without a visit.",
            ),
            p(
              "Your device also keeps the recordings that it has downloaded, up to 20 MB, so that they play without a signal. When you clear your browser data, they go too.",
            ),
            p(
              "What Food remembers stays on your device: the taste buttons that you leave pressed, the changes that you make to an order, and what you ask for in every dish. It is not sent to us. Clearing your browser data removes it, and Safari can remove it after seven days without a visit.",
            ),
            p(
              "Our servers keep short-lived logs of requests, with your IP address. We do not count page visits.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "when-you-sign-in-or-pay",
          title: "2.2 When you sign in or pay",
          blocks: [
            p(
              "Your email address, an account ID, your sign-in sessions with the IP address and the browser they came from, and your Thailand Pass: when it started, whether it is paid or cancelled, when the next payment is, when we reminded you, your time zone for the hours in our emails, and when you agreed to start it straight away. Paddle collects your payment details; we never see your card.",
            ),
            p(
              "When you start a payment, your device keeps a note of it, so that you do not pay twice: your account ID, the time, whether Paddle said that it is paid, and the end of your current Pass, if you have one. The app removes the note when it sees that your new Pass is on or that you were not charged. If it sees neither, for example because you closed it, it uses the note for three days at most. The note then stays on your device, also after you sign out, until you buy again or clear your browser data.",
            ),
            p(
              "Your saved phrases and your progress are not part of your account. They stay on your device, also after you sign out. The device remembers which account they belong to, so another account on the same device starts with its own, empty progress.",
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
          "To sign you in, send sign-in codes, and check whether you have a Thailand Pass. We do this to provide the service you asked for (GDPR Art. 6(1)(b)).",
        ),
        p(
          "To keep the service secure, using short-lived server logs. We do this because we have a legitimate interest in a working, safe service (Art. 6(1)(f)).",
        ),
        p(
          "We write to you by email when your free days start, two days before the first payment, and when you cancel. We send no other reminders. We use no advertising trackers and never sell your data.",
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
          `Railway, Neon, Resend and Cloudflare process data for us under written contracts. ${merchantOfRecord} is an independent controller with its own policy.`,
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
              ["Stores accounts and Thailand Passes"],
              ["Email, account ID, sessions with IP address and browser, Thailand Pass"],
              ["EU (Frankfurt)"],
              ["DPF, SCCs"],
              [link("Policy", "https://neon.com/privacy-policy")],
            ],
            [
              ["Resend"],
              ["Sends sign-in codes and emails about your Thailand Pass"],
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
              ["Paddle"],
              ["Payments, receipts and VAT (independent controller)"],
              ["Name, email, billing country, payment details"],
              ["UK"],
              ["UK adequacy"],
              [link("Policy", "https://www.paddle.com/legal/privacy")],
            ],
          ],
        },
      ],
    },
    {
      id: "ai-voices-and-recordings",
      title: "5. AI and voices",
      blocks: [
        p(
          'All practice audio is made ahead of time by an AI voice and is marked "AI voice" in the app. No data about you is sent to make it. The app does not use your microphone. If we add AI help that uses what you type, we add the provider to the table above before it goes live.',
        ),
      ],
    },
    {
      id: "how-long-we-keep-it",
      title: "6. How long we keep it",
      blocks: [
        p(
          "We keep your account until you ask us to delete it. Deleting it ends your Thailand Pass at Paddle and removes your email address and your progress from our database. A record of the Pass without your email address stays there for a while, so that a late payment can be given back. Our database backups expire within 7 days. Server logs are kept only for a short time. Paddle keeps payment records as tax law requires.",
        ),
      ],
    },
    {
      id: "your-rights",
      title: "7. Your rights",
      blocks: [
        p(
          `You can ask to see, correct, export or delete your data, restrict or object to how we use it, and withdraw a consent you gave. To delete your account, email ${supportEmail} and ask us to delete it. We answer requests within one month.`,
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
