import type { Voice } from "@streetthai/content";
import type { PoliteParticle } from "@streetthai/db";
import { useEffect, useState } from "react";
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
 * `DEFAULT_LEARNER_VOICE` during SSR and until the learner saves a polite particle in Settings.
 */
export function useLearnerVoice(connection: DbConnection | undefined): Voice {
  const [voice, setVoice] = useState<Voice>(DEFAULT_LEARNER_VOICE);

  useEffect(() => {
    if (connection === undefined) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void connection.open().then(
      ({ db }) => {
        if (!active) return;
        const sync = () => {
          const saved = db.politeParticle();
          setVoice(saved === undefined ? DEFAULT_LEARNER_VOICE : voiceForPoliteParticle(saved));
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

  return voice;
}

const voiceByPoliteParticle = {
  krap: "male",
  ka: "female",
} as const satisfies Readonly<Record<PoliteParticle, Voice>>;

const politeParticleByVoice = {
  male: "krap",
  female: "ka",
} as const satisfies Readonly<Record<Voice, PoliteParticle>>;
