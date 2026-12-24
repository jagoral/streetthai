import type { Dish, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { fadeChange } from "../../lib/screen-change.ts";
import { DEFAULT_LEARNER_VOICE } from "../learner/use-learner-voice.ts";
import { orderParts } from "./order-parts.ts";

export interface FoodListProps {
  dishes: readonly Dish[];
  voice?: Voice;
}

/**
 * The Food tab: one row per loaded dish with its name and the dish alone as tone syllables, without how
 * many and the polite word. A row opens its dish page with the order to show the vendor.
 */
export function FoodList({ dishes, voice = DEFAULT_LEARNER_VOICE }: FoodListProps) {
  return (
    <AppShell title="Food" gutter="close">
      {dishes.length === 0 ? (
        <BodyText>No dishes yet.</BodyText>
      ) : (
        <ul className="-mx-3 flex flex-col gap-1 pt-2">
          {dishes.map(({ slug, name, sentences }) => (
            <li key={slug}>
              <Link
                to="/food/$slug"
                params={{ slug }}
                viewTransition={fadeChange}
                aria-label={name}
                className="flex items-center gap-4 rounded-3xl px-3 pt-2.5 pb-1.5 transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-muted"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="text-ui-lead">{name}</span>
                  <ToneSyllables
                    syllables={sentences[voice].syllables.slice(
                      0,
                      orderParts(sentences[voice]).firstRow,
                    )}
                    size="list"
                  />
                </span>
                <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
