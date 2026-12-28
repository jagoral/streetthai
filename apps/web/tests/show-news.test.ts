import { expect, test } from "vitest";
import { createShowNews } from "../src/sync/show-news.ts";

function openPage() {
  const page = Object.assign(new EventTarget(), {
    document: Object.assign(new EventTarget(), { visibilityState: "visible" as const }),
  });
  const shown: string[] = [];
  const arrivals: (() => void)[] = [];
  const onNews = createShowNews({
    page,
    onArrival: (tell) => arrivals.push(tell),
    refresh: () => shown.push("shown"),
  });
  return {
    onNews,
    shown,
    touch: () => page.dispatchEvent(new Event("pointerdown")),
    leaveForAnotherWindow: () => page.dispatchEvent(new Event("blur")),
    comeBack: () => page.document.dispatchEvent(new Event("visibilitychange")),
    arrive: () => arrivals.forEach((tell) => tell()),
  };
}

test("news shows at once on a page that nobody has touched", () => {
  const { onNews, shown, arrive } = openPage();
  onNews();
  expect(shown).toHaveLength(1);
  arrive();
  expect(shown).toHaveLength(1);
});

test("after a touch it waits for the next page, or for somebody to come back", () => {
  const { onNews, shown, touch, arrive, comeBack } = openPage();
  touch();
  onNews();
  expect(shown).toHaveLength(0);
  arrive();
  expect(shown).toHaveLength(1);
  onNews();
  expect(shown).toHaveLength(1);
  comeBack();
  onNews();
  expect(shown).toHaveLength(2);
});

test("a window that stayed in sight while somebody was in another one shows news at once", () => {
  const { onNews, shown, touch, leaveForAnotherWindow } = openPage();
  touch();
  leaveForAnotherWindow();
  onNews();
  expect(shown).toHaveLength(1);
});
