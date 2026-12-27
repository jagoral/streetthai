import type { PhraseCard, TopicSummary, WordSetSummary } from "@streetthai/content";
import { Suspense, useState } from "react";
import type { ClickSoundsSetting } from "../../audio/click-sounds-setting.ts";
import { useAccess, type AccessStore } from "../../billing/access-store.ts";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { ListPane, ListStage } from "../../stage/list-stage.tsx";
import { StageFrame, StageHeading, headingTop } from "../../stage/stage-frame.tsx";
import { createStageMemory, type StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { SavedPane } from "../saved/saved-pane.tsx";
import type { PhraseSave, SavedHere } from "../saved/use-saved.tsx";
import { SettingsPane } from "../settings/settings-pane.tsx";
import type { Places } from "../topics/places.ts";
import { TopicsPane } from "../topics/topics-pane.tsx";
import { WordsPane } from "../words/words-pane.tsx";
import { DelayedDialog } from "./delayed-dialog.tsx";
import { ExtendStage } from "./extend-stage.tsx";
import { OfferStage } from "./offer-stage.tsx";
import { offerLead } from "./offer-lead.ts";
import type { OfferCounts } from "./offer.ts";
import { PassDays, PassNotice } from "./pass-days.tsx";
import { PassOnDays, PassOnPhrase } from "./pass-on-stage.tsx";
import { StageButton, StageGap, StageTitle } from "./stage-parts.tsx";
import { doneLabel, subscribedWords } from "./paywall-words.tsx";
import type { Paywall } from "./use-paywall.ts";

export interface PaywallDesktopFrameProps {
  connection: DbConnection;
  billingApi: BillingApiClient;
  clock: Clock;
  accessStore: AccessStore;
  memory: StageMemory;
  clickSoundsSetting: ClickSoundsSetting;
  topics: readonly TopicSummary[];
  sets: readonly WordSetSummary[];
  places: Places;
  /** Whether the list of Topics leads to Listen to prices. */
  hasPrices: boolean;
  /** Whether it leads to Listen to answers. */
  hasAnswers: boolean;
  /** The locked Word Set that led here. */
  set?: WordSetSummary | undefined;
  topic?: TopicSummary | undefined;
  phrase?: PhraseCard | undefined;
  saved?: SavedHere | undefined;
  onClose: () => void;
}

export interface PaywallDesktopProps extends PaywallDesktopFrameProps {
  paywall: Paywall;
  counts: OfferCounts;
  onGoToSettings: () => void;
  motion?: RideMotion | undefined;
  save?: PhraseSave | undefined;
}

/**
 * The Paywall from 1024px: the list that led here stays, and the offer stands on the stage. The list
 * rests while a payment runs. A locked phrase that a payment opened wakes up where it stands, and only
 * then the locks leave the list.
 */
export function PaywallDesktop({
  paywall,
  counts,
  onGoToSettings,
  motion,
  save,
  ...frame
}: PaywallDesktopProps) {
  const { connection, phrase, topic, onClose, saved } = frame;
  const access = useLastKnownAccess(frame.accessStore);
  const voice = useLearnerVoice(connection);
  const [awake, setAwake] = useState(false);
  const { phase, now, activeUntil, subscribedUntil, isFull } = paywall;
  const isResting = phase.kind !== "idle" && !(phase.kind === "activated" && awake);
  const waking = phrase !== undefined && isResting;
  const lead = offerLead(phrase, topic, voice);

  function stage() {
    if (phase.kind === "activated") {
      return phrase === undefined ? (
        <PassOnDays
          expiresAt={phase.expiresAt}
          now={now}
          isExtending={paywall.isExtending}
          action={doneLabel(phrase, topic)}
          onDone={paywall.done}
        />
      ) : (
        <PassOnPhrase
          phrase={phrase}
          line={phrase.lines[voice]}
          expiresAt={phase.expiresAt}
          now={now}
          onAwake={() => setAwake(true)}
          onDone={paywall.done}
          motion={motion}
        />
      );
    }
    if (lead !== undefined && (access === undefined || paywall.opensLead)) {
      return <UnsureStage title={lead.title} />;
    }
    if (subscribedUntil !== null) {
      return <SubscribedStage activeUntil={subscribedUntil} onGoToSettings={onGoToSettings} />;
    }
    if (activeUntil === null) {
      return (
        <OfferStage
          paywall={paywall}
          counts={counts}
          lead={lead}
          topicId={topic?.id}
          onBack={lead === undefined || saved?.list === "saved" ? undefined : onClose}
          save={save}
        />
      );
    }
    if (!isFull) return <ExtendStage paywall={paywall} activeUntil={activeUntil} />;
    return (
      <StageFrame className="pb-3">
        <PassDays title="Thailand Pass" activeUntil={activeUntil} now={now}>
          <PassNotice>{paywall.buttonLabel}</PassNotice>
        </PassDays>
      </StageFrame>
    );
  }

  return (
    <>
      <ListStage
        list={
          <OfferPane
            {...frame}
            access={waking ? listAccess(paywall) : access}
            waiting={phrase === undefined ? paywall.isBusy : isResting}
          />
        }
      >
        {stage()}
      </ListStage>
      <DelayedDialog
        open={phase.kind === "timed_out"}
        isExtending={paywall.isExtending}
        onDone={onGoToSettings}
      />
    </>
  );
}

/** The list and an empty stage while the device's storage opens. */
export function PaywallDesktopFrame(props: PaywallDesktopFrameProps) {
  const [memory] = useState(createStageMemory);
  const title = props.phrase?.meaning ?? props.topic?.title;
  return (
    <ListStage list={<OfferPane {...props} memory={memory} access={undefined} waiting={false} />}>
      {title === undefined ? <StageFrame>{null}</StageFrame> : <UnsureStage title={title} />}
    </ListStage>
  );
}

interface OfferPaneProps extends PaywallDesktopFrameProps {
  access: ListAccess | undefined;
  waiting: boolean;
}

function OfferPane({
  connection,
  billingApi,
  clock,
  memory,
  clickSoundsSetting,
  topics,
  sets,
  places,
  hasPrices,
  hasAnswers,
  set,
  topic,
  phrase,
  saved,
  access,
  waiting,
  onClose,
}: OfferPaneProps) {
  const voice = useLearnerVoice(connection);
  if (phrase !== undefined && saved?.list === "saved") {
    return (
      <SavedPane
        saved={saved}
        openId={phrase.id}
        access={access}
        memory={memory}
        waiting={waiting}
      />
    );
  }
  if (set !== undefined) {
    return (
      <WordsPane
        sets={sets}
        openId={set.id}
        access={access}
        memory={memory}
        onReopen={onClose}
        waiting={waiting}
      />
    );
  }
  if (topic !== undefined) {
    return (
      <TopicsPane
        topics={topics}
        openId={topic.id}
        voice={voice}
        access={access}
        memory={memory}
        savedCount={saved?.rows?.length}
        sets={sets}
        places={places}
        hasPrices={hasPrices}
        hasAnswers={hasAnswers}
        onReopen={onClose}
        waiting={waiting}
      />
    );
  }
  return (
    <Suspense
      fallback={
        <ListPane title="Settings" openId={undefined} memory={memory}>
          {null}
        </ListPane>
      }
    >
      <SettingsPane
        connection={connection}
        billingApi={billingApi}
        clock={clock}
        memory={memory}
        clickSoundsSetting={clickSoundsSetting}
        open="pass"
        waiting={waiting}
      />
    </Suspense>
  );
}

interface UnsureStageProps {
  title: string;
}

/** The title alone, until the app knows whether what led here is locked. */
function UnsureStage({ title }: UnsureStageProps) {
  const window = useStageWindow();
  return (
    <StageFrame>
      <StageGap size={headingTop(window) + 24} />
      <StageHeading label={null} title={title} />
    </StageFrame>
  );
}

interface SubscribedStageProps {
  activeUntil: Date;
  onGoToSettings: () => void;
}

function SubscribedStage({ activeUntil, onGoToSettings }: SubscribedStageProps) {
  const window = useStageWindow();
  const { title, text } = subscribedWords(activeUntil);
  return (
    <StageFrame className="pb-3">
      <StageGap size={headingTop(window)} />
      <StageTitle>{title}</StageTitle>
      <p className="mt-3 mb-7 max-w-155 shrink-0 text-ui-lead-lg leading-6.5 text-muted-foreground">
        {text}
      </p>
      <StageButton onClick={onGoToSettings}>Back to Settings</StageButton>
    </StageFrame>
  );
}

/** The access the offer was made for, as the list beside it reads it. */
function listAccess({ access, endedAt }: Paywall): ListAccess {
  return { hasPaidAccess: access.hasPaidAccess, passEndedAt: endedAt };
}

/** The Learner's access. Signing in asks the server again, and the last answer stays until then. */
function useLastKnownAccess(store: AccessStore): ListAccess | undefined {
  const access = useAccess(store);
  const [known, setKnown] = useState(access);
  if (access !== undefined && access !== known) setKnown(access);
  return access ?? known;
}
