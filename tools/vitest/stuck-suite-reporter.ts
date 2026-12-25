import type { Reporter } from "vitest/node";

export interface StuckSuiteOptions {
  /**
   * How long a run may be silent. It must be longer than the longest single step, which is a hook (30 s),
   * and than the screenshot of a failure with the hook after it (5 s and 30 s).
   */
  quietMs: number;
  /** Calls `run` after `ms`, and returns how to take that back. */
  after?: (ms: number, run: () => void) => () => void;
  /** Ends the run with a message. Prints it and leaves the process with an error by default. */
  stop?: (message: string) => void;
}

/**
 * Ends a browser run whose page has stopped answering. Vitest limits each test and hook with a timer inside
 * the page, so a page that hangs takes its limits with it, and the run would wait until CI cancels it. This
 * one counts in Node. The run fails, and the message has what was running and each failure until then.
 */
export class StuckSuiteReporter implements Reporter {
  constructor({ quietMs, after = afterTimer, stop = leave }: StuckSuiteOptions) {
    this.#quietMs = quietMs;
    this.#after = after;
    this.#stop = stop;
  }

  onTestRunStart(specifications: readonly WatchedSpecification[]): void {
    this.#modules.clear();
    this.#running.clear();
    this.#failed.length = 0;
    this.#isWatching = specifications.some(({ project }) => project.isBrowserEnabled());
    this.#hearLife();
  }

  onTestModuleQueued({ relativeModuleId }: RunningModule): void {
    this.#modules.add(relativeModuleId);
    this.#hearLife();
  }

  onTestModuleEnd({ relativeModuleId }: RunningModule): void {
    this.#modules.delete(relativeModuleId);
    this.#hearLife();
  }

  onTestCaseReady(testCase: RunningTest): void {
    this.#running.set(testCase.id, { testCase, hook: undefined });
    this.#hearLife();
  }

  onTestCaseResult(testCase: RunningTest): void {
    this.#running.delete(testCase.id);
    if (testCase.result().state === "failed") this.#failed.push(testCase);
    this.#hearLife();
  }

  onHookStart({ name, entity }: RunningHook): void {
    const running = this.#running.get(entity.id);
    if (running !== undefined) running.hook = name;
    this.#hearLife();
  }

  onHookEnd({ entity }: RunningHook): void {
    const running = this.#running.get(entity.id);
    if (running !== undefined) running.hook = undefined;
    this.#hearLife();
  }

  onTestRunEnd(): void {
    this.#isWatching = false;
    this.#cancel?.();
  }

  #hearLife(): void {
    this.#cancel?.();
    if (!this.#isWatching) return;
    this.#cancel = this.#after(this.#quietMs, () => this.#stop(this.#message()));
  }

  #message(): string {
    const running = [...this.#running.values()];
    const named = new Set(running.map(({ testCase }) => testCase.module.relativeModuleId));
    const loading = [...this.#modules].filter((id) => !named.has(id));
    return [
      `The tests stopped answering: nothing has happened for ${this.#quietMs / 1000} s, longer than a hook or a test may take.`,
      "The last that the page told was still running:",
      ...running.map(
        ({ testCase, hook }) => `  ${nameOf(testCase)}${hook === undefined ? "" : ` (in ${hook})`}`,
      ),
      ...loading.map((id) => `  ${id}`),
      ...(this.#failed.length === 0 ? [] : ["Failed before that:"]),
      ...this.#failed.flatMap((testCase) => [`  ${nameOf(testCase)}`, ...errorsOf(testCase)]),
    ].join("\n");
  }

  readonly #quietMs: number;
  readonly #after: (ms: number, run: () => void) => () => void;
  readonly #stop: (message: string) => void;
  readonly #modules = new Set<string>();
  readonly #running = new Map<string, RunningState>();
  readonly #failed: RunningTest[] = [];
  #isWatching = false;
  #cancel: (() => void) | undefined;
}

export interface RunningModule {
  readonly relativeModuleId: string;
}

export interface RunningTest {
  readonly id: string;
  readonly fullName: string;
  readonly module: RunningModule;
  result(): RunningResult;
}

interface RunningResult {
  readonly state: string;
  readonly errors?: readonly RunningError[] | undefined;
}

interface RunningError {
  readonly message: string;
  readonly stack?: string | undefined;
}

interface RunningState {
  readonly testCase: RunningTest;
  hook: string | undefined;
}

interface RunningHook {
  readonly name: string;
  readonly entity: HookOwner;
}

interface HookOwner {
  readonly id: string;
}

interface WatchedSpecification {
  readonly project: WatchedProject;
}

interface WatchedProject {
  isBrowserEnabled(): boolean;
}

function nameOf({ module, fullName }: RunningTest): string {
  return `${module.relativeModuleId} > ${fullName}`;
}

function errorsOf(testCase: RunningTest): readonly string[] {
  const errors = testCase.result().errors ?? [];
  return errors.flatMap(({ message, stack }) =>
    (stack ?? message).split("\n").map((line) => `    ${line}`),
  );
}

function afterTimer(ms: number, run: () => void): () => void {
  const timer = setTimeout(run, ms);
  return () => clearTimeout(timer);
}

function leave(message: string): void {
  console.error(`\n${message}\n`);
  process.exit(1);
}
