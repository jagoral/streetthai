import { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import {
  createDbConnection,
  useStreetThaiDb,
  type DbConnection,
} from "../src/db/use-street-thai-db.ts";

test("a page that waited for the database opens without a complaint of React", async () => {
  const complaints = heardByConsole();
  const connection = newConnection();
  mount(connection);
  await expect.element(page.getByText("Waiting")).toBeVisible();
  await expect.element(page.getByText("Open with 2 polite words")).toBeVisible();
  expect(complaints).toEqual([]);
});

test("a page that comes when the database is open does not wait for it", async () => {
  const connection = newConnection();
  await connection.open();
  const waits = mount(connection);
  await expect.element(page.getByText("Open with 2 polite words")).toBeVisible();
  expect(waits).toEqual([]);
});

interface PartProps {
  connection: DbConnection;
}

function Part({ connection }: PartProps) {
  const { politeParticles } = useStreetThaiDb(connection);
  return <p>{`Open with ${politeParticles.length} polite words`}</p>;
}

interface WaitingProps {
  waits: string[];
}

function Waiting({ waits }: WaitingProps) {
  waits.push("waiting");
  return <p>Waiting</p>;
}

/** Gives each time that the page stood there without the database. */
function mount(connection: DbConnection): readonly string[] {
  const waits: string[] = [];
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  onTestFinished(async () => {
    root.unmount();
    container.remove();
    await (await connection.open()).db.close();
  });
  root.render(
    <Suspense fallback={<Waiting waits={waits} />}>
      <Part connection={connection} />
    </Suspense>,
  );
  return waits;
}

function newConnection(): DbConnection {
  return createDbConnection({
    loadStorage: async () => getRxStorageDexie(),
    name: "streetthai-open-db-test",
  });
}

function heardByConsole(): readonly string[] {
  const heard: string[] = [];
  const { error } = console;
  console.error = (...parts: readonly unknown[]) => void heard.push(parts.map(String).join(" "));
  onTestFinished(() => {
    console.error = error;
  });
  return heard;
}
