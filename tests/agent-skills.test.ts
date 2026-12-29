import {
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { expect, onTestFinished, test } from "vitest";

const repoRoot = join(import.meta.dirname, "..");
const maxDescriptionWords = 60;
const maxMenuSkills = 12;
const thirdPartySkill = "design-taste-frontend";

test("every skill is named after its directory, so typing the name starts it", () => {
  expect(misnamed(readSkills(repoRoot))).toEqual([]);
});

test("every skill has a description of at most 60 words, because each session pays for it", () => {
  expect(badDescriptions(readSkills(repoRoot))).toEqual([]);
});

test("no skill is closed to the owner and to agents at once, because then nobody can start it", () => {
  expect(unreachable(readSkills(repoRoot))).toEqual([]);
});

test("the menu of the owner holds at most 12 skills", () => {
  const menu = menuSkills(readSkills(repoRoot));
  expect(menu.length, `in the menu: ${menu.join(", ")}`).toBeLessThanOrEqual(maxMenuSkills);
});

test("every link and every .agents path in the skills and the shared pages leads to a file", () => {
  expect(brokenPointers(repoRoot)).toEqual([]);
});

test("every skill that AGENTS.md names exists", () => {
  const named = skillsNamedIn(readFileSync(join(repoRoot, "AGENTS.md"), "utf8"));
  expect(named).toContain("formal-verify");
  expect(named).toContain("gh-stack");
  expect(named).toContain("add-rule");
  expect(missingSkills(repoRoot, named)).toEqual([]);
});

test("a skill with another name than its directory is found", () => {
  const root = fixture({
    ".agents/skills/spike/SKILL.md": skill("name: spikes\ndescription: Try it."),
  });
  expect(misnamed(readSkills(root))).toEqual(["spike"]);
});

test("a missing or too long description is found, also when it runs over several lines", () => {
  const words = Array.from({ length: maxDescriptionWords + 1 }, () => "word");
  const root = fixture({
    ".agents/skills/fits/SKILL.md": skill(`name: fits\ndescription: ${words.slice(1).join(" ")}`),
    ".agents/skills/folded/SKILL.md": skill(
      `name: folded\ndescription: >-\n  ${words.slice(0, 30).join(" ")}\n  ${words.slice(30).join(" ")}`,
    ),
    ".agents/skills/long/SKILL.md": skill(`name: long\ndescription: ${words.join(" ")}`),
    ".agents/skills/none/SKILL.md": skill("name: none"),
  });
  expect(badDescriptions(readSkills(root))).toEqual([
    "folded: 61 words",
    "long: 61 words",
    "none: 0 words",
  ]);
});

test("a skill that sets both flags is found, and either flag alone is fine", () => {
  const hidden = "user-invocable: false";
  const typed = "disable-model-invocation: true";
  const root = fixture({
    ".agents/skills/both/SKILL.md": skill(`name: both\ndescription: Both.\n${hidden}\n${typed}`),
    ".agents/skills/hidden/SKILL.md": skill(`name: hidden\ndescription: Hidden.\n${hidden}`),
    ".agents/skills/typed/SKILL.md": skill(`name: typed\ndescription: Typed.\n${typed}`),
  });
  expect(unreachable(readSkills(root))).toEqual(["both"]);
  expect(menuSkills(readSkills(root))).toEqual(["typed"]);
});

test("a menu with one skill too many is found", () => {
  const names = Array.from({ length: maxMenuSkills + 1 }, (_, index) => `skill-${index}`);
  const root = fixture(
    Object.fromEntries(
      names.map((name) => [
        `.agents/skills/${name}/SKILL.md`,
        skill(`name: ${name}\ndescription: One.`),
      ]),
    ),
  );
  expect(menuSkills(readSkills(root)).length).toBeGreaterThan(maxMenuSkills);
});

test("a dead link and a dead .agents path are found, outside code blocks and third-party skills", () => {
  const root = fixture({
    ".agents/shared/pitch.md":
      "[gone](../skills/gone/SKILL.md) and [here](pitch.md#the-ask-filter)",
    ".agents/skills/spike/SKILL.md": [
      "[web](https://example.com/page) [part](#part) [shared](../../shared/pitch.md)",
      "Read `.agents/shared/lost.md`, then `.agents/shared/pitch.md`.",
      "```md\n[a template](never/there.md)\n```",
    ].join("\n"),
    [`.agents/skills/${thirdPartySkill}/SKILL.md`]: "[theirs](gone.md)",
  });
  expect(brokenPointers(root)).toEqual([
    ".agents/shared/pitch.md: ../skills/gone/SKILL.md",
    ".agents/skills/spike/SKILL.md: .agents/shared/lost.md",
  ]);
});

test("a skill that AGENTS.md names but nobody wrote is found", () => {
  const root = fixture({
    ".agents/skills/spike/SKILL.md": skill("name: spike\ndescription: Try it."),
  });
  const named = skillsNamedIn(
    [
      "Load the `formal-verify` skill, then run `bun run check` on `/api/v1`.",
      "## Skills",
      "- `gone` - never on `main`.",
      "- `spike` - rough, with `--open`.",
      "Suggest `/ticket` to the owner.",
    ].join("\n\n"),
  );
  expect(named).toEqual(["formal-verify", "gone", "spike", "ticket"]);
  expect(missingSkills(root, named)).toEqual(["formal-verify", "gone", "ticket"]);
});

interface Skill {
  readonly directory: string;
  readonly fields: ReadonlyMap<string, string>;
}

function readSkills(root: string): readonly Skill[] {
  return globSync(".agents/skills/*/SKILL.md", { cwd: root })
    .toSorted()
    .map((path) => ({
      directory: basename(dirname(path)),
      fields: frontMatter(readFileSync(join(root, path), "utf8")),
    }));
}

function frontMatter(page: string): ReadonlyMap<string, string> {
  const block = /^---\n(.*?)\n---\n/su.exec(page)?.[1] ?? "";
  const fields = [...block.matchAll(/^([\w-]+):(.*(?:\n[ \t]+.*)*)/gmu)];
  return new Map(fields.map(([, key = "", value = ""]) => [key, plainText(value)]));
}

function plainText(value: string): string {
  return value
    .trim()
    .replace(/^[>|][+-]?\s+/u, "")
    .replace(/^(["'])(.*)\1$/su, "$2")
    .replaceAll(/\s+/gu, " ");
}

function misnamed(skills: readonly Skill[]): readonly string[] {
  return skills
    .filter(({ directory, fields }) => fields.get("name") !== directory)
    .map(({ directory }) => directory);
}

function badDescriptions(skills: readonly Skill[]): readonly string[] {
  return skills
    .map(({ directory, fields }) => ({
      directory,
      words: (fields.get("description") ?? "").split(" ").filter(Boolean).length,
    }))
    .filter(({ words }) => words === 0 || words > maxDescriptionWords)
    .map(({ directory, words }) => `${directory}: ${words} words`);
}

function unreachable(skills: readonly Skill[]): readonly string[] {
  return skills
    .filter((entry) => isHidden(entry) && entry.fields.get("disable-model-invocation") === "true")
    .map(({ directory }) => directory);
}

function menuSkills(skills: readonly Skill[]): readonly string[] {
  return skills.filter((entry) => !isHidden(entry)).map(({ directory }) => directory);
}

function isHidden({ fields }: Skill): boolean {
  return fields.get("user-invocable") === "false";
}

function brokenPointers(root: string): readonly string[] {
  return globSync([".agents/skills/**/*.md", ".agents/shared/**/*.md"], { cwd: root })
    .filter((path) => !path.startsWith(`.agents/skills/${thirdPartySkill}/`))
    .toSorted()
    .flatMap((path) => {
      const page = readFileSync(join(root, path), "utf8");
      const links = linksIn(page).filter((link) => !existsSync(join(root, dirname(path), link)));
      const paths = agentPathsIn(page).filter((target) => !existsSync(join(root, target)));
      return [...new Set([...links, ...paths])].map((target) => `${path}: ${target}`);
    });
}

function linksIn(page: string): readonly string[] {
  const prose = page
    .replaceAll(/^ *(`{3,}).*?^ *\1`*$/gmsu, "")
    .replaceAll(/`[^`\n]*`(?!\])/gu, "");
  return [...prose.matchAll(/\]\(([^)\s]+)\)/gu)]
    .map(([, target = ""]) => target)
    .filter((target) => !/^(?:[a-z]+:|#)/u.test(target))
    .map((target) => target.replace(/#.*$/u, ""));
}

function agentPathsIn(page: string): readonly string[] {
  return [...page.matchAll(/(?<![\w/}])\.agents\/[\w./-]*/gu)].map(([path]) =>
    path.replace(/\.+$/u, ""),
  );
}

function skillsNamedIn(agentsPage: string): readonly string[] {
  const skillsSection = agentsPage.split(/^## Skills$/mu)[1]?.split(/^## /mu)[0] ?? "";
  const named = [
    ...agentsPage.matchAll(/`([a-z][a-z-]*)` skill\b/gu),
    ...skillsSection.matchAll(/^- `([a-z][a-z-]*)`/gmu),
    ...agentsPage.matchAll(/`\/([a-z][a-z-]*)(?: [^`]*)?`/gu),
  ].map(([, name = ""]) => name);
  return [...new Set(named)];
}

function missingSkills(root: string, names: readonly string[]): readonly string[] {
  return names.filter((name) => !existsSync(join(root, ".agents/skills", name, "SKILL.md")));
}

function skill(fields: string): string {
  return `---\n${fields}\n---\n\n# Title\n`;
}

function fixture(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), "agent-skills-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
