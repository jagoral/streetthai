import { expect, test } from "vitest";
import { noChoices } from "../src/features/about-you/conversation-places.ts";
import { saidIds } from "../src/features/about-you/said-lines.ts";

const everybody = ["hello", "my-name-sam", "whats-your-name"];

test("who said all lines of the first conversation said their own country and work", () => {
  const choices = { ...noChoices, name: "Kim", country: "from-canada", occupation: "on-holiday" };
  expect(saidIds(choices)).toEqual([...everybody, "from-canada", "on-holiday", "nice-to-meet-you"]);
});

test("a country that the Learner wrote and a work that is not there are no lines", () => {
  const choices = {
    ...noChoices,
    country: "another",
    ownCountry: "Brazil",
    occupation: "none",
  };
  expect(saidIds(choices)).toEqual([...everybody, "nice-to-meet-you"]);
});
