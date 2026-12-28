import type { PhraseCard, TopicSummary, WordSetSummary } from "@streetthai/content";
import { Suspense, useState } from "react";
import type { ClickSoundsSetting } from "../../audio/click-sounds-setting.ts";
import { useAccess, type AccessStore } from "../../billing/access-store.ts";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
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
import { OfferStage } from "./offer-stage.tsx";
import type { OfferLead } from "./offer-lead.ts";
import type { OfferCounts } from "./offer.ts";
import { StageGap } from "./stage-parts.tsx";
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
  lead: OfferLead | undefined;
  save?: PhraseSave | undefined;
}

/** The Paywall from 1024px: the list that led here stays, and the offer stands on the stage. */
export function PaywallDesktop({ paywall, counts, lead, save, ...frame }: PaywallDesktopProps) {
  const { topic, onClose, saved } = frame;
  const access = useLastKnownAccess(frame.accessStore);
  const isUnsure = lead !== undefined && access === undefined;
  return (
    <ListStage
      list={<OfferPane {...frame} access={access} waiting={paywall.phase.kind !== "idle"} />}
    >
      {isUnsure || paywall.isLeaving ? (
        <UnsureStage title={lead?.title} />
      ) : (
        <OfferStage
          paywall={paywall}
          counts={counts}
          lead={lead}
          topicId={topic?.id}
          onBack={lead === undefined || saved?.list === "saved" ? undefined : onClose}
          save={save}
        />
      )}
    </ListStage>
  );
}

/** The list and an empty stage while the device's storage opens. */
export function PaywallDesktopFrame(props: PaywallDesktopFrameProps) {
  const [memory] = useState(createStageMemory);
  const title = props.phrase?.meaning ?? props.topic?.title;
  return (
    <ListStage list={<OfferPane {...props} memory={memory} access={undefined} waiting={false} />}>
      <UnsureStage title={title} />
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
  title: string | undefined;
}

/** The title alone, until the app knows whether what led here is locked. */
function UnsureStage({ title }: UnsureStageProps) {
  const window = useStageWindow();
  if (title === undefined) return <StageFrame>{null}</StageFrame>;
  return (
    <StageFrame>
      <StageGap size={headingTop(window) + 24} />
      <StageHeading label={null} title={title} />
    </StageFrame>
  );
}

/** The Learner's access. Signing in asks the server again, and the last answer stays until then. */
function useLastKnownAccess(store: AccessStore): ListAccess | undefined {
  const access = useAccess(store);
  const [known, setKnown] = useState(access);
  if (access !== undefined && access !== known) setKnown(access);
  return access ?? known;
}
