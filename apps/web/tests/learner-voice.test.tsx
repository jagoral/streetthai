import { createFoodMemory } from "../src/features/food/food-memory.ts";
import { mapStorage } from "./map-storage.ts";
import { designTokensCss } from "@streetthai/ui";
import { createRoot } from "react-dom/client";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createDbConnection, type DbConnection } from "../src/db/use-street-thai-db.ts";
import { politeParticleForVoice, voiceForPoliteParticle } from "../src/db/learner-voice-store.ts";
import { useLearnerVoice } from "../src/features/learner/use-learner-voice.ts";
import { DishDesktop } from "../src/features/food/dish-desktop.tsx";
import { FoodMenu } from "../src/features/food/food-menu.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { packDishes } from "./dish-content.ts";
import globalCss from "../src/styles.css?inline";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { mountRoutes } from "./router-harness.tsx";

/** Nobody has chosen anything yet. */
const food = createFoodMemory(() => mapStorage());

const TEST_DB_NAME = "streetthai-learner-voice-test";

const cleanups: Array<() => Promise<void>> = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

beforeEach(async () => {
  await clearTestDatabases(TEST_DB_NAME);
});

afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) {
    await cleanup();
  }
  await clearTestDatabases(TEST_DB_NAME);
});

test("maps polite particle settings and content voices losslessly in both directions", () => {
  expect(voiceForPoliteParticle("krap")).toBe("male");
  expect(voiceForPoliteParticle("ka")).toBe("female");
  expect(politeParticleForVoice("male")).toBe("krap");
  expect(politeParticleForVoice("female")).toBe("ka");
});

test("useLearnerVoice falls back to male without throwing when storage fails to open", async () => {
  const connection: DbConnection = createDbConnection({
    loadStorage: () => Promise.reject(new Error("storage unavailable")),
    name: TEST_DB_NAME,
  });

  function VoiceProbe() {
    const voice = useLearnerVoice(connection);
    return <p data-testid="voice">{voice}</p>;
  }

  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(<VoiceProbe />);
  cleanups.push(async () => {
    root.unmount();
    container.remove();
  });

  await expect.element(page.getByTestId("voice")).toHaveTextContent("male");
});

test("a dish opened from a menu that was loaded directly plays in the saved voice", async () => {
  await page.viewport(1280, 800);
  const options = { loadStorage: async () => getRxStorageDexie(), name: TEST_DB_NAME };
  const { db } = await createDbConnection(options).open();
  await db.savePoliteParticle("ka");
  await db.close();

  const connection = createDbConnection(options);
  cleanups.push(async () => (await connection.open()).db.close());
  const [dish] = packDishes();
  if (dish === undefined) throw new Error("the pack has no dishes");
  const audio = new FakeAudioPlayer();
  const memory = createStageMemory();
  const slower = createSlowerStore();
  const { unmount } = mountRoutes({
    initialPath: "/food",
    routes: [
      {
        path: "/food",
        component: () => <FoodMenu dishes={[dish]} food={food} memory={memory} />,
      },
      {
        path: "/food/$slug",
        component: function OpenDish() {
          const voice = useLearnerVoice(connection);
          return (
            <DishDesktop food={food} {...{ dish, audio, slower, voice, memory }} dishes={[dish]} />
          );
        },
      },
    ],
  });
  await connection.open();
  await page.getByRole("link", { name: dish.name }).click();
  await expect
    .poll(() => document.querySelector('[data-slot="order-line"] [lang="th"]')?.textContent)
    .toBe(dish.sentences.female.thai);
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toEqual([dish.sentences.female.clip?.url]);
  unmount();
});

async function clearTestDatabases(nameFragment: string): Promise<void> {
  const databases = await indexedDB.databases();
  const matching = databases
    .map((entry) => entry.name)
    .filter((name): name is string => typeof name === "string" && name.includes(nameFragment));

  await Promise.all(
    matching.map(
      (name) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.deleteDatabase(name);
          request.addEventListener("success", () => resolve(), { once: true });
          request.addEventListener(
            "error",
            () => reject(request.error ?? new Error(`Failed to delete ${name}`)),
            { once: true },
          );
          request.addEventListener(
            "blocked",
            () =>
              reject(
                new Error(
                  `Deletion of IndexedDB database "${name}" was blocked by an open connection`,
                ),
              ),
            { once: true },
          );
        }),
    ),
  );
}
