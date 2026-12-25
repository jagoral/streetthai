import { expect, test } from "vitest";
import { StuckSuiteReporter, type RunningTest } from "../stuck-suite-reporter.ts";

const times = testNamed("times > nothing is cut");
const fruits = testNamed("fruits > nothing is cut");

test("a quiet run stops, and names the test that was running and its hook", () => {
  const { reporter, wait, stops } = watched();
  reporter.onTestCaseReady(fruits);
  reporter.onTestCaseResult(fruits);
  reporter.onTestCaseReady(times);
  reporter.onHookStart({ name: "beforeEach", entity: times });
  wait(75_000);
  expect(stops).toEqual([
    [
      "The tests stopped answering: nothing has happened for 75 s, longer than a hook or a test may take.",
      "The last that the page told was still running:",
      "  word-sets.test.tsx > times > nothing is cut (in beforeEach)",
    ].join("\n"),
  ]);
});

test("each sign of life starts the wait again", () => {
  const { reporter, wait, stops } = watched();
  reporter.onTestCaseReady(times);
  wait(74_999);
  reporter.onHookStart({ name: "beforeEach", entity: times });
  wait(74_999);
  reporter.onHookEnd({ name: "beforeEach", entity: times });
  wait(74_999);
  reporter.onTestCaseResult(times);
  wait(74_999);
  expect(stops).toEqual([]);
  wait(1);
  expect(stops).toHaveLength(1);
});

test("the tests that had failed before are named with their errors", () => {
  const { reporter, wait, stops } = watched();
  const failed = testNamed("fruits > nothing is cut", ["expected 3 to be 4", "Hook timed out"]);
  reporter.onTestCaseReady(failed);
  reporter.onTestCaseResult(failed);
  wait(75_000);
  expect(stops[0]).toContain(
    [
      "Failed before that:",
      "  word-sets.test.tsx > fruits > nothing is cut",
      "    expected 3 to be 4",
      "    Hook timed out",
    ].join("\n"),
  );
});

test("a file that was still loading is named", () => {
  const { reporter, wait, stops } = watched();
  reporter.onTestModuleQueued({ relativeModuleId: "word-sets.test.tsx" });
  reporter.onTestModuleQueued({ relativeModuleId: "topics.test.tsx" });
  reporter.onTestModuleEnd({ relativeModuleId: "topics.test.tsx" });
  wait(75_000);
  expect(stops[0]).toContain("was still running:\n  word-sets.test.tsx");
  expect(stops[0]).not.toContain("topics");
});

test("a run that has ended is not watched, and neither is one without a browser", () => {
  const ended = watched();
  ended.reporter.onTestRunEnd();
  ended.wait(75_000);
  expect(ended.stops).toEqual([]);

  const inNode = watched(false);
  inNode.reporter.onTestCaseReady(times);
  inNode.wait(75_000);
  expect(inNode.stops).toEqual([]);
});

function testNamed(fullName: string, errors: readonly string[] = []): RunningTest {
  return {
    id: fullName,
    fullName,
    module: { relativeModuleId: "word-sets.test.tsx" },
    result: () => ({
      state: errors.length > 0 ? "failed" : "passed",
      errors: errors.map((message) => ({ message })),
    }),
  };
}

interface Due {
  readonly at: number;
  readonly run: () => void;
}

/** A run that has started, on a clock that moves only with `wait`. */
function watched(isBrowserEnabled = true) {
  const stops: string[] = [];
  let now = 0;
  let due: Due | undefined;
  const reporter = new StuckSuiteReporter({
    quietMs: 75_000,
    after: (ms, run) => {
      const own = { at: now + ms, run };
      due = own;
      return () => {
        if (due === own) due = undefined;
      };
    },
    stop: (message) => stops.push(message),
  });
  reporter.onTestRunStart([{ project: { isBrowserEnabled: () => isBrowserEnabled } }]);
  const wait = (ms: number) => {
    now += ms;
    if (due === undefined || due.at > now) return;
    const { run } = due;
    due = undefined;
    run();
  };
  return { reporter, wait, stops };
}
