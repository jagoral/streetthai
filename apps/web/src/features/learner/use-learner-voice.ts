import type { Voice } from "@streetthai/content";
import type { PoliteParticle } from "@streetthai/db";
import { useCallback, useEffect, useState } from "react";
import type { DbConnection } from "../../db/use-street-thai-db.ts";

/** Default speaker voice before the learner saves a polite particle in Settings. */
export const DEFAULT_LEARNER_VOICE: Voice = "male";

/** Maps a persisted `PoliteParticle` preference (`"krap"` / `"ka"`) to its content `Voice`. */
export function voiceForPoliteParticle(particle: PoliteParticle): Voice {
  return voiceByPoliteParticle[particle];
}

/** Maps a content `Voice` (`"male"` / `"female"`) to its persisted `PoliteParticle` preference. */
export function politeParticleForVoice(voice: Voice): PoliteParticle {
  return politeParticleByVoice[voice];
}

/**
 * Non-blocking, SSR-safe subscription to the learner's saved speaker voice from RxDB. Returns
 * `DEFAULT_LEARNER_VOICE` during SSR and until the learner saves a polite particle.
 */
export function useLearnerVoice(connection: DbConnection | undefined): Voice {
  return useLearnerVoiceChoice(connection).voice;
}

/** The learner's voice, and how a switch on any screen changes it for the whole app. */
export interface LearnerVoiceChoice {
  readonly voice: Voice;
  readonly choose: (voice: Voice) => void;
}

/**
 * `useLearnerVoice` with a way to change it. A choice shows at once and is saved as the polite
 * particle; when the device cannot save it, it lasts as long as the screen.
 */
export function useLearnerVoiceChoice(connection: DbConnection | undefined): LearnerVoiceChoice {
  const [voice, setVoice] = useState<Voice>(
    () => (connection && lastKnown.get(connection)) ?? DEFAULT_LEARNER_VOICE,
  );

  useEffect(() => {
    if (connection === undefined) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void connection.open().then(
      ({ db }) => {
        if (!active) return;
        const sync = () => {
          const saved = db.politeParticle();
          const next = saved === undefined ? DEFAULT_LEARNER_VOICE : voiceForPoliteParticle(saved);
          lastKnown.set(connection, next);
          setVoice(next);
        };
        sync();
        const subscription = db.learnerSettings.subscribeChanges(sync);
        unsubscribe = () => subscription.unsubscribe();
      },
      () => undefined,
    );

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [connection]);

  const choose = useCallback(
    (next: Voice) => {
      setVoice(next);
      void connection
        ?.open()
        .then(({ db }) => db.savePoliteParticle(politeParticleForVoice(next)))
        .catch(() => undefined);
    },
    [connection],
  );

  return { voice, choose };
}

const lastKnown = new WeakMap<DbConnection, Voice>();

const voiceByPoliteParticle = {
  krap: "male",
  ka: "female",
} as const satisfies Readonly<Record<PoliteParticle, Voice>>;

const politeParticleByVoice = {
  male: "krap",
  female: "ka",
} as const satisfies Readonly<Record<Voice, PoliteParticle>>;
