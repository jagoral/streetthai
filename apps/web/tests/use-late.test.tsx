import { createRoot } from "react-dom/client";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { useLate } from "../src/lib/use-late.ts";

test("a part that could not load is asked for again at another place, and only there", async () => {
  let asked = 0;
  const load = () => {
    asked += 1;
    return asked === 1 ? Promise.reject(new Error("no signal")) : Promise.resolve("loaded");
  };
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  onTestFinished(() => {
    root.unmount();
    container.remove();
  });
  root.render(<Late load={load} place="/phrases/one" />);
  await expect.poll(() => asked).toBe(1);
  root.render(<Late load={load} place="/phrases/one" />);
  await expect.element(page.getByText("missing")).toBeVisible();
  expect(asked).toBe(1);
  root.render(<Late load={load} place="/phrases/two" />);
  await expect.element(page.getByText("loaded")).toBeVisible();
  root.render(<Late load={load} place="/phrases/three" />);
  await expect.element(page.getByText("loaded")).toBeVisible();
  expect(asked).toBe(2);
});

interface LateProps {
  readonly load: () => Promise<string>;
  readonly place: string;
}

function Late({ load, place }: LateProps) {
  return <p>{useLate(load, true, place) ?? "missing"}</p>;
}
