import { legalTitles, link, p, type LegalDocument } from "./legal-document.ts";
import { merchantOfRecord, privacyTextDate, sellerLine, supportEmail } from "./seller.ts";

/**
 * Interim Privacy Policy text (TOM-68 R2), drafted from Product Vision 04 and ADR-0007/0008.
 */
export const privacyPolicy: LegalDocument = {
  slug: "privacy",
  title: legalTitles.privacy,
  lastUpdated: privacyTextDate,
  effective: privacyTextDate,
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
              "What you do in the app stays on your device: your saved phrases, the phrases you have opened, your settings, your place in each Topic, the days on which you heard a phrase, left it with Next or said it in the first conversation that the app had before, the answers you missed, your last talk at the drinks stall with the lines you have chosen there, and the name, country and work that you gave there or give in a talk. So does what you do in the Daily Talk: each line that you said, with the days and how it went; the evenings and the talks that you have finished; where you left the talk; where you are in your first visit, and the lines that you want to learn next; what you chose and told there, such as a dish, a name or a word of your own; and what you told about your days. Clearing your browser data removes it, and Safari can remove it after seven days without a visit.",
            ),
            p(
              "Your device also keeps the recordings that it has downloaded, up to 20 MB, so that they play without a signal. When you clear your browser data, they go too.",
            ),
            p(
              "What Food remembers stays on your device: the taste buttons that you leave pressed, and the changes that you make to an order. It is not sent to us. Clearing your browser data removes it, and Safari can remove it after seven days without a visit. What Food remembers while you are signed in is also removed after you sign out, as section 2.2 says.",
            ),
            p(
              "Our servers keep short-lived logs of requests, with your IP address. We do not count page visits.",
            ),
            p(
              "What is learned on a device while nobody is signed in belongs to nobody yet. At the next sign-in, the app asks whose it is, and only a yes that is confirmed once more adds it to that person's account. The question names the first phrases, so whoever signs in there can read them. It never says who learned them. After a no, the phrases stay on that device until somebody says that they are theirs or the website data is deleted, and the app asks the next person who signs in there. The polite word is a setting: it is sent without this question. After a yes, the name, the country, the work, the last talk at the drinks stall, the Daily Talk with what was told in it, and the food choices that were given there also show in the app on that device, if that person has given none. The days that were told there are added to theirs on that device.",
            ),
            p(
              "Sometimes a person left no phrases there, but only a name, a country, a work, a day that they told about or a talk. Then the app asks the next person who signs in whether it was them. It does not ask a person who already has progress on that device. After a no, it stays on the device, and nobody sees it, until the website data is deleted. The app does not ask about food choices alone: a person who signs in there and has no progress on that device finds them in Food. If the person has progress there already, the choices stay on the device, and nobody sees them, until the website data is deleted. None of this is sent to an account.",
            ),
          ],
        },
        {
          kind: "subsection",
          id: "when-you-sign-in-or-pay",
          title: "2.2 When you sign in or pay",
          blocks: [
            p(
              "When you ask for a sign-in code, we keep it, in a scrambled form, with your email address until a later sign-in clears it. We also keep your email address, an account ID, and your sign-in sessions with the IP address and the browser they came from, and the times of these.",
            ),
            p(
              "Your Thailand Pass: we keep when it started, whether it is paid or cancelled, when you cancelled it, when the next payment is or when it ends, when we reminded you, your time zone for the hours in our emails, when you agreed to start it straight away, the date of the terms that you agreed to, Paddle's numbers for you, your subscription and your payments, and the messages from Paddle about it, such as a refund, with their times. Paddle collects your payment details; we never see your card.",
            ),
            p(
              "When you are signed in, our server logs also hold your account ID, the status of your Thailand Pass, what you ask us to do with it, such as a cancel, how often your progress has changed, how many entries were sent, refused and received, and whether your account is full, but not which phrases. Paddle sends us messages about your Pass, and our server compares your Pass with Paddle. Then the logs also hold the number and kind of the message, your account ID, Paddle's number for your subscription, the status and the end of your Pass before and after it, whether you agreed to start the Pass straight away, and whether we reminded you.",
            ),
            p(
              "When you start a payment, your device keeps a note of it, so that you do not pay twice: your account ID, the time, and whether Paddle said that it is paid. The app removes the note when it sees that your Pass is on or that you were not charged, or when our server hears of no payment shortly after you close the payment window. If it sees neither, for example because you closed it, it uses the note for three days at most. The note then stays on your device, also after you sign out, until you buy again or clear your browser data.",
            ),
            p(
              "Your saved phrases and your progress. What you learn while you are signed in goes to your account, so that you find it on every device where you sign in. The app sends what the next five paragraphs name.",
            ),
            p(
              "Your phrases: the phrases you saved or removed, and when you saved them; the phrases you opened, in which order, and the day you last opened each of them; which of them you heard or left with Next; the phrases that you built word by word to the end; and the phrases at which you started a Topic.",
            ),
            p(
              "Your days: for each phrase, the days on which you heard it, left it with Next or said it in the first conversation that the app had before, at most the last 30. The app may not have noted the single days before your first sign-in on a device. Then it sends only how many days there were, and which was the last one.",
            ),
            p(
              "Your practice: the older phrases that the app showed you again each day, after which new phrase they came, and which of them you finished or did not remember; and the answers you missed.",
            ),
            p(
              "Your lines: for each line that you said in a talk, the days on which you said it by yourself, needed help, missed it or could not speak, at most the last 100 of each; and which evenings of the Daily Talk and which talks you have finished. A line about your day is sent like every other line: it says that you practised it, not that it is true. A line that names a country is never sent, and a line about work only once you have heard its phrase on its own page.",
            ),
            p(
              "Your settings: your polite word, whether you finished the first conversation that the app had before, and whether you finished or hid the introduction to the sounds. With all of this go random numbers, which tell the browsers and the saved phrases apart.",
            ),
            p(
              "Your name, your country, your work, what you told about your days, your last talk at the drinks stall with the lines you have chosen there, where you left the Daily Talk and what you chose and told in it, what Food remembers, your other settings and the recordings stay on your device. If you open or save a phrase that names a country, we get the phrase as it stands in our list, not the country that you chose. If you open or save a phrase about work, we get that phrase, but not that it is your work.",
            ),
            p(
              "After you sign out, the app starts empty on that device. If you sign out without a signal, our server keeps the sign-in, with the IP address and the browser, for up to 90 days, and deletes it when somebody signs in to the app after that. The recordings, and settings such as the theme and the sounds, stay there for whoever uses it next. Everything else of yours is removed from the device once all of your progress has reached your account, also what was only on the device, such as your name. This happens when the app opens there again, which is usually at once. The app tells you after the sign-out whether everything was sent. If something could not be sent, all of it stays on the device until you sign in there again, and the app shows it to nobody else. It also all stays there, unseen, when you have told about your days, because no account holds them. In rare cases a browser loses only a part of its data. Then the app may not know any more whose the saved phrases are, and can show them to whoever opens it. To remove it earlier, delete the website data of StreetThai in the browser. What was not sent is then lost. Only your account ID, a random number, and the note about a payment can stay on the device. With the account ID, the app remembers that you have said no to some phrases, and does not ask you again. The app also uses it to ask only you about a copy that may hold your own progress.",
            ),
            p(
              "The app signs you out by itself on a device when the app was not opened there with a signal for 90 days, or when your account is deleted. The app learns of it the next time that it has a signal. Until then nothing changes, and what is learned there counts as yours. After that the app hides your progress on that device, starts empty, and asks whose account it was. The question and Settings there show a part of your email address: the first two letters and the last one before the @, or only the first letter of a short name. After the @ they show the name of a large email service such as gmail.com, or else only the first letter and the ending. If a payment is open in another tab, the app waits until it is over. Your progress stays on the device, also what was not sent, until you sign in there again, or until somebody opens Settings there and removes it. By itself, the app never deletes phrases that were not sent.",
            ),
            p(
              "What is learned there after that is added to an account only after somebody signs in there and says that it is theirs. In rare cases the app does not know whose a phrase is. Then it asks you, or the next person who signs in there. After a no, or after another person has signed in there, you may have to enter your name, country and work again, and your last talk at the drinks stall, what you chose and told in the Daily Talk, and your food choices may be gone.",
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
          "To sign you in, send sign-in codes, check whether you have a Thailand Pass, and give you the same progress on all your devices. We do this to provide the service you asked for (GDPR Art. 6(1)(b)).",
        ),
        p(
          "To keep the service secure, using short-lived server logs. We do this because we have a legitimate interest in a working, safe service (Art. 6(1)(f)).",
        ),
        p(
          "We write to you by email when your Thailand Pass starts, two days before the first payment after free days, and when you cancel. We send no other reminders. We use no advertising trackers and never sell your data.",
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
              [
                "IP address, request logs, email address, messages from Paddle, and what the app sends to your account",
              ],
              ["EU (Netherlands)"],
              ["DPF, SCCs"],
              [link("Policy", "https://railway.com/legal/privacy")],
            ],
            [
              ["Neon"],
              ["Stores accounts, progress and Thailand Passes"],
              [
                "Email, account ID, sessions with IP address and browser, saved phrases and progress, Thailand Pass",
              ],
              ["EU (Frankfurt)"],
              ["DPF, SCCs"],
              [link("Policy", "https://neon.com/privacy-policy")],
            ],
            [
              ["Resend"],
              ["Sends sign-in codes and emails about your Thailand Pass"],
              ["Email address, the text of these emails, and Paddle's numbers in alarms to us"],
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
              [
                "Name, email, account ID, billing country, payment details, time zone, when you agreed to start the Thailand Pass straight away, and the date of the terms",
              ],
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
          "We keep your account, your saved phrases and your progress until you ask us to delete your account. Then we end your Thailand Pass at Paddle and delete your email address, your saved phrases and your progress from our database. Our database backups expire within 7 days. If you had a Thailand Pass or opened its payment form, a record of it stays, without your email address, so that a late payment can be given back: your account ID, when the Pass started, was cancelled and ended, when we reminded you, your time zone, when you agreed to start it straight away, the date of the terms that you agreed to, Paddle's numbers for you, your subscription and your payments, and the messages from Paddle about it with their times. Server logs are kept only for a short time. Paddle keeps payment records as tax law requires.",
        ),
        p(
          "We cannot reach your devices. After the deletion, a copy of your progress can stay on phones and computers where you used the app. To remove it, open Settings there while nobody is signed in, and look under “Also on this phone”, or “Also on this device” on a computer. If Settings does not offer to remove it, delete the website data of StreetThai in the browser.",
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
