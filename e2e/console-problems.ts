import type { Page } from "@playwright/test";

/**
 * Collects every console error and warning and every uncaught error of a page. It leaves out one
 * message: the advert that RxDB's free Dexie storage prints when the database opens.
 */
export function collectConsoleProblems(page: Page): readonly string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    if (!message.text().startsWith(rxdbAdvert)) problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

const rxdbAdvert = "-------------- RxDB Open Core RxStorage -------------------------------\n";
