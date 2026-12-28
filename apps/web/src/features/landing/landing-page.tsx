import type { TopicPhrase } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, type Ref } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { LogoMark } from "../../components/logo-mark.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { introductionCopy } from "../conversation/conversation-copy.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import type { LandingContent } from "./landing-content.ts";
import { LandingWord } from "./landing-word.tsx";
import { spelled, wordsOf } from "./line-words.ts";

export interface LandingPageProps {
  content: LandingContent;
  onStart: () => void;
  /** The way back into a conversation that was left before its end. */
  resume?: Resume | undefined;
  /** Takes the focus back to Start. */
  startRef?: Ref<HTMLButtonElement>;
  /** Whether the app has taken the page over. */
  isLive?: boolean;
  /** The way in for somebody who has an account. */
  account?: LandingAccountWay | undefined;
  /** Tells whether Start was pressed before the app ran. The page asks once, as soon as it is live. */
  takeEarly?: (() => boolean) | undefined;
}

export interface LandingAccountWay {
  readonly onSignIn: () => void;
  readonly ref: Ref<HTMLButtonElement>;
  /** Where the progress is, for somebody who has signed out here or in. It takes the place of what the app is. */
  readonly status?: LandingStatus | undefined;
}

export interface LandingStatus {
  readonly text: string;
  /** What stands after the link "Sign in". Without it there is no link, because somebody is signed in. */
  readonly afterLink?: string;
}

export interface Resume {
  /** What the button says, such as "Go on to your lines". */
  readonly label: string;
  /** What the quiet button under it says, which opens the first line or goes on with a practice. */
  readonly startAgain: string;
  readonly onResume: () => void;
  readonly onStartAgain: () => void;
}

/** The first page of somebody new: what the app is, one real word with its tones, and what Start opens. */
export function LandingPage({
  content: { phrase, freePhrases, hasConversation },
  onStart,
  resume,
  startRef,
  isLive = true,
  account,
  takeEarly,
}: LandingPageProps) {
  const hasTakenEarly = useRef(false);
  useEffect(() => {
    if (!isLive || hasTakenEarly.current) return;
    hasTakenEarly.current = true;
    if (takeEarly?.() === true) (resume?.onResume ?? onStart)();
  }, [isLive, onStart, resume, takeEarly]);

  return (
    <main data-slot="landing" className={landingClassName}>
      <LandingBar account={account} />
      <Welcome freePhrases={freePhrases} account={account} />
      <span className="min-h-3 flex-1 lg:min-h-7" />
      <FirstWord phrase={phrase} />
      <span className="min-h-3 flex-1 lg:min-h-7" />
      <LandingStart
        hasConversation={hasConversation}
        onStart={onStart}
        resume={resume}
        startRef={startRef}
        isNew={account?.status === undefined}
      />
      <span className="hidden flex-1 lg:block" />
    </main>
  );
}

/** The frame that the landing page and the choice of the polite word share. */
export const landingClassName =
  "isolate mx-auto flex min-h-dvh w-full max-w-120 flex-col bg-background px-6 pt-[env(safe-area-inset-top,0px)] pb-[max(8px,env(safe-area-inset-bottom,0px))] text-foreground lg:max-w-354 lg:px-12 lg:pb-6 lg:[@media(height<45rem)]:pb-2 snug:px-22";

export function LandingBar({ account }: Pick<LandingPageProps, "account">) {
  return (
    <header className="flex h-13 shrink-0 items-center justify-between lg:h-22">
      <div className="flex items-center gap-2.5 lg:gap-3">
        <LogoMark className="h-7 w-auto" />
        <p className="text-[1.0625rem] leading-[1.5rem] font-medium lg:text-[1.25rem] lg:leading-[1.75rem]">
          StreetThai
        </p>
      </div>
      <div className="flex items-center gap-6 text-ui-md lg:text-[0.9375rem] lg:leading-[1.375rem]">
        <LegalLinks className="hidden gap-6 lg:flex" />
        {account !== undefined && account.status === undefined && (
          <button
            ref={account.ref}
            type="button"
            onClick={account.onSignIn}
            className="touch-control min-h-11 min-w-11 whitespace-nowrap underline-offset-4 hover:underline max-lg:active:opacity-60"
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
}

interface LegalLinksProps {
  className: string;
}

function LegalLinks({ className }: LegalLinksProps) {
  return (
    <nav aria-label="Legal" className={cn("text-muted-foreground", className)}>
      {legalLinks.map(({ to, label }) => (
        <Link
          key={to}
          to={to}
          className="touch-control flex min-h-11 min-w-11 items-center justify-center transition-colors duration-120 hover:text-foreground max-lg:active:opacity-60"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

type WelcomeProps = Pick<LandingContent, "freePhrases"> & Pick<LandingPageProps, "account">;

function Welcome({ freePhrases, account }: WelcomeProps) {
  return (
    <div className="@container shrink-0 pt-3.5 max-[22.5rem]:pt-1 lg:pt-4">
      <h1 className="text-[min(2.3125rem,10.8cqi)] leading-[1.135] tracking-[-0.03em] lg:text-[4rem] lg:leading-[4.375rem] lg:tracking-[-0.035em]">
        Speak everyday Thai
      </h1>
      <p className="pt-2 text-ui-lead leading-6 text-muted-foreground lg:text-[1.25rem] lg:leading-[1.75rem]">
        {account?.status === undefined ? (
          <>
            Listen to short phrases and repeat them.{" "}
            <span className="inline-block">{`The first ${freePhrases} are free.`}</span>
          </>
        ) : (
          <Status {...account.status} account={account} />
        )}
      </p>
    </div>
  );
}

interface StatusProps extends LandingStatus {
  account: LandingAccountWay;
}

function Status({ text, afterLink, account }: StatusProps) {
  if (afterLink === undefined) return text;
  return (
    <>
      {text}{" "}
      <button
        ref={account.ref}
        type="button"
        onClick={account.onSignIn}
        className="relative inline-block text-foreground underline decoration-1 underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-2.5 touch-control max-lg:active:opacity-60"
      >
        Sign in
      </button>{" "}
      {afterLink}
    </>
  );
}

interface FirstWordProps {
  phrase: TopicPhrase;
}

/** The phrase without its polite word, which belongs to the next page. No clip says it alone. */
function FirstWord({ phrase }: FirstWordProps) {
  const { words } = wordsOf(phrase.lines.male);
  return (
    <section className="@container shrink-0">
      <h2 className="text-[1.125rem] leading-[1.625rem] font-medium wrap-anywhere lg:text-[1.5rem] lg:leading-[2rem]">
        {asTitle(phrase.meaning)}
      </h2>
      <p className="sr-only">{spelled(words)}</p>
      <div
        aria-hidden="true"
        className="mt-2 flex gap-[0.42em] text-[min(25cqi,clamp(30px,calc((100dvh-424px)/5.5),72px))] lg:mt-3 lg:text-[6rem] lg:[@media(height<50rem)]:text-[4.5rem]"
      >
        {words.map((word, index) => (
          <LandingWord key={index} syllables={word} />
        ))}
      </div>
      <p className="pt-4 text-ui-md text-muted-foreground max-[22.5rem]:text-ui-sm lg:pt-6">
        The lines show how your voice moves.
      </p>
    </section>
  );
}

const noAccount = "No account is needed.";

interface LandingStartProps {
  hasConversation: boolean;
  onStart: () => void;
  resume: Resume | undefined;
  startRef: Ref<HTMLButtonElement> | undefined;
  /** Whether nobody has just signed out here or in, so that it helps to know that no account is needed. */
  isNew: boolean;
}

/** Says what Start opens. Without the conversation it leads to Home, and the way to Sound Spelling is here. */
function LandingStart({ hasConversation, onStart, resume, startRef, isNew }: LandingStartProps) {
  const hasIntroduction = hasConversation && resume === undefined;
  return (
    <div className="shrink-0">
      {!hasConversation && (
        <SoundsLink
          name="landing-sounds"
          className="touch-control mb-3.5 flex min-h-11 items-center justify-between text-ui-md text-muted-foreground active:opacity-60 lg:hidden"
        >
          {soundsTitle}
          <Chevron direction="forward" className="size-4.5 shrink-0" />
        </SoundsLink>
      )}
      <div className="flex flex-col lg:flex-row lg:items-center lg:gap-7">
        {hasIntroduction && (
          <div className="pb-4.5 max-[22.5rem]:pb-3 lg:order-last lg:max-w-176 lg:pb-0">
            <h2 className="text-ui-lead font-medium max-[22.5rem]:text-ui-md">
              {introductionCopy.title}
            </h2>
            <p className="pt-1 text-ui-md text-muted-foreground lg:pt-0.5">
              {introductionCopy.text}
              {isNew && <span className="hidden lg:inline"> {noAccount}</span>}
            </p>
          </div>
        )}
        <button
          ref={startRef}
          type="button"
          data-early="start"
          onClick={resume?.onResume ?? onStart}
          className={cn(
            actClassName,
            "w-full bg-primary text-primary-foreground lg:min-w-45 lg:w-auto",
          )}
        >
          {resume?.label ?? "Start"}
        </button>
        {resume === undefined ? (
          isNew && (
            <p
              className={cn(
                "pt-3.5 text-center text-ui-sm text-muted-foreground lg:pt-0 lg:text-ui-md",
                hasIntroduction && "lg:hidden",
              )}
            >
              {noAccount}
            </p>
          )
        ) : (
          <button
            type="button"
            onClick={resume.onStartAgain}
            className="touch-control -mt-1 -mb-1.5 flex min-h-11 items-center justify-center text-ui-md underline-offset-4 hover:underline max-lg:active:opacity-60 lg:my-0"
          >
            {resume.startAgain}
          </button>
        )}
        {!hasConversation && (
          <SoundsLink
            name="landing-sounds-wide"
            className="hidden items-center gap-1 rounded-full text-ui-md whitespace-nowrap underline-offset-4 hover:underline lg:inline-flex"
          >
            {soundsTitle}
            <Chevron direction="forward" className="size-4.5" />
          </SoundsLink>
        )}
      </div>
      <LegalLinks className="flex flex-wrap justify-center gap-x-4.5 pt-1 text-ui-sm lg:hidden" />
      <noscript>
        <p className="pt-3 text-ui-md">StreetThai needs JavaScript to play the phrases.</p>
      </noscript>
    </div>
  );
}

/** The one large button of a page before Home. */
export const actClassName =
  "flex min-h-16 items-center justify-center rounded-[34px] px-3 py-2 text-center text-[1.125rem] leading-[1.625rem] font-medium transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 data-pressed:scale-97 motion-reduce:scale-100! lg:min-h-17 lg:px-8";

const legalLinks = [
  { to: "/terms", label: "Terms" },
  { to: "/privacy", label: "Privacy" },
  { to: "/refund", label: "Refunds" },
] as const;
