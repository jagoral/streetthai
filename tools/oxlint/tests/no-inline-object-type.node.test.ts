import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";
import { noInlineObjectTypeRule } from "../rules/no-inline-object-type.ts";

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });

const errors = [{ messageId: "noInlineObjectType" }];

ruleTester.run("no-inline-object-type", noInlineObjectTypeRule, {
  valid: [
    "interface Placement { scale: number } function place(size: number): Placement { return { scale: size }; }",
    "interface Options { issues?: string[] } function make(options: Options = {}) { return options; }",
    "type Fetch = (input: { url: string }) => Promise<Response>;",
    "interface Sender { send: (message: { to: string }) => void }",
    "const config: { port: number } = { port: 3000 };",
    "function make() { interface Local { a: string } const value: Local = { a: '' }; return value; }",
    "function make() { type Local = { a: string }; const value: Local = { a: '' }; return value; }",
  ],
  invalid: [
    {
      code: "function place(size: number): { scale: number } { return { scale: size }; }",
      errors,
    },
    { code: "function make(options: { issues?: string[] } = {}) { return options; }", errors },
    { code: "const handle = (event: { set: (value: string) => void }) => event;", errors },
    { code: "class Api { handle(request: { url: string }) { return request; } }", errors },
    { code: "function collect() { const calls: { input: string }[] = []; return calls; }", errors },
    {
      code: "function read() { return JSON.parse('{}') as { entries: { tag: string }[] }; }",
      errors,
    },
    { code: "function use() { return useState<{ open: boolean }>({ open: false }); }", errors },
    { code: "declare function load(options: { id: string }): void;", errors },
  ],
});
