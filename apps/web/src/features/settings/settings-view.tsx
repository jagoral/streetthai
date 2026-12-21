import type { PoliteParticle, StreetThaiDb } from "@streetthai/db";
import { Suspense, useCallback, useOptimistic, useSyncExternalStore, useTransition } from "react";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";

export interface SettingsViewProps {
  connection: DbConnection;
}

/**
 * Learner settings screen; it suspends while the database opens, and a failure to open or save
 * reaches the nearest error boundary.
 */
export function SettingsView({ connection }: SettingsViewProps) {
  return (
    <AppShell title="Settings">
      <Suspense fallback={<BodyText role="status">Loading your settings...</BodyText>}>
        <PoliteParticlePicker connection={connection} />
      </Suspense>
    </AppShell>
  );
}

function PoliteParticlePicker({ connection }: SettingsViewProps) {
  const { db, politeParticles } = useStreetThaiDb(connection);
  const [politeParticle, showPoliteParticle] = useOptimistic(useSavedPoliteParticle(db));
  const [saving, startSaving] = useTransition();

  function choose(next: PoliteParticle) {
    startSaving(async () => {
      showPoliteParticle(next);
      await db.savePoliteParticle(next);
    });
  }

  return (
    <fieldset
      aria-busy={saving}
      disabled={saving}
      className="flex flex-col gap-2 rounded-lg border p-4"
    >
      <legend className="px-2">Polite particle</legend>
      {politeParticles.map((particle) => (
        <label key={particle} className="flex items-center gap-2">
          <input
            type="radio"
            name="polite-particle"
            value={particle}
            checked={politeParticle === particle}
            onChange={() => choose(particle)}
          />
          {particle}
        </label>
      ))}
    </fieldset>
  );
}

function useSavedPoliteParticle(db: StreetThaiDb): PoliteParticle | undefined {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = db.learnerSettings.subscribeChanges(onChange);
      return () => subscription.unsubscribe();
    },
    [db],
  );
  const read = useCallback(() => db.politeParticle(), [db]);
  return useSyncExternalStore(subscribe, read, read);
}
