import { stdout } from "node:process";
import { whoActsIn } from "../acts.ts";
import { nobodyActs } from "../lib/data/nobody-acts.ts";
import { proposalFor } from "./act-questions.ts";
import { linesToAsk } from "./lines-to-ask.ts";

const decided: ReadonlySet<string> = new Set(Object.values(nobodyActs).flat());
const open = (await linesToAsk()).filter(({ id }) => !decided.has(id) && !whoActsIn(id));

for (const line of open) {
  const proposal = proposalFor(line);
  const words = "does" in proposal ? proposal.does.join(" + ") : `nobody (${proposal.nobody})`;
  stdout.write(`${line.id}: ${line.meaning} -> ${words}\n`);
}
stdout.write(`${open.length} lines wait for somebody who reads them. When in doubt: nobody.\n`);
