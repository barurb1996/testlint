import { beforeAll, describe, expect, it } from "vitest";
import { runRules } from "../src/core/runner.js";
import { formatConsole } from "../src/reporters/console.js";
import { formatJson } from "../src/reporters/json.js";
import type { Finding, Rule } from "../src/core/types.js";

const noTodo: Rule = {
  id: "no-todo",
  description: "Reports TODO comments",
  defaultSeverity: "warning",
  extensions: [".ts"],
  check({ file, report }) {
    file.content.split("\n").forEach((line, i) => {
      const col = line.indexOf("TODO");
      if (col >= 0) report({ message: "TODO found", location: { line: i + 1, column: col + 1 } });
    });
  },
};

const files = [
  { path: "a.ts", content: "const x = 1;\n// TODO fix\n" },
  { path: "b.java", content: "// TODO java\n" },
];

describe("runRules", () => {
  it("reports findings with defaults and respects extensions", async () => {
    const f = await runRules(files, [noTodo], { rules: {} });
    expect(f).toEqual([
      { ruleId: "no-todo", severity: "warning", message: "TODO found", file: "a.ts", location: { line: 2, column: 4 } },
    ]);
  });

  it("applies severity override", async () => {
    const f = await runRules(files, [noTodo], { rules: { "no-todo": "error" } });
    expect(f[0]?.severity).toBe("error");
  });

  it("skips rules set to off", async () => {
    expect(await runRules(files, [noTodo], { rules: { "no-todo": "off" } })).toEqual([]);
  });
});

describe("reporters", () => {
  let findings: Finding[] = [];
  beforeAll(async () => {
    findings = await runRules(files, [noTodo], { rules: {} });
  });

  it("console: summary for clean run", () => {
    expect(formatConsole([], 3)).toContain("no problems found (3 files scanned)");
  });

  it("console: lists findings", () => {
    const out = formatConsole(findings, 2);
    expect(out).toContain("a.ts");
    expect(out).toContain("2:4");
    expect(out).toContain("[no-todo]");
  });

  it("json: is parseable", () => {
    const parsed = JSON.parse(formatJson(findings, 2));
    expect(parsed.filesScanned).toBe(2);
    expect(parsed.findings).toHaveLength(1);
  });
});
