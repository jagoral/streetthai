import type { PhraseCard, TopicSummary, WordSetSummary } from "@streetthai/content";
import { Suspense, useState, type ReactNode } from "react";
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
import type { PhraseSave, SavedHere } from "../saved/use-saved.tsx";
import { SettingsPane } from "../settings/settings-pane.tsx";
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
  sets: readonly WordSetSummary[];
  /** The list of Phrases, which stands beside the offer of a locked phrase or Topic. It rests while a payment runs. */
  listOfPhrases: (isResting: boolean) => ReactNode;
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
  sets,
  listOfPhrases,
  set,
  topic,
  phrase,
  access,
  waiting,
  onClose,
}: OfferPaneProps) {
  if (phrase !== undefined) return listOfPhrases(waiting);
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
  if (topic !== undefined) return listOfPhrases(waiting);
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
