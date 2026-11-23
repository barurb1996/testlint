import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { runRules } from "../src/core/runner.js";
import { allRules } from "../src/rules/index.js";
import type { Finding } from "../src/core/types.js";

async function lint(ruleId: string, relPath: string): Promise<Finding[]> {
  const rule = allRules.find((r) => r.id === ruleId);
  if (!rule) throw new Error(`unknown rule ${ruleId}`);
  const path = `fixtures/${relPath}`;
  const content = await readFile(path, "utf8");
  return runRules([{ path, content }], [rule], { rules: {} });
}

const lines = (f: Finding[]) => f.map((x) => x.location.line);

describe("no-assertion", () => {
  it("flags tests without assertions", async () => {
    expect(lines(await lint("no-assertion", "no-assertion/bad.ts"))).toEqual([3, 7, 9]);
  });
  it("accepts tests with assertions, helpers, skips", async () => {
    expect(await lint("no-assertion", "no-assertion/good.ts")).toEqual([]);
  });
});

describe("tautological-assertion", () => {
  it("flags literal and self comparisons", async () => {
    expect(lines(await lint("tautological-assertion", "tautological-assertion/bad.ts"))).toEqual([4, 8, 13, 17, 21, 22, 26]);
  });
  it("accepts real comparisons", async () => {
    expect(await lint("tautological-assertion", "tautological-assertion/good.ts")).toEqual([]);
  });
});

describe("no-hard-sleep", () => {
  it("flags fixed sleeps", async () => {
    expect(lines(await lint("no-hard-sleep", "no-hard-sleep/bad.ts"))).toEqual([3, 4, 5]);
  });
  it("accepts condition-based waits", async () => {
    expect(await lint("no-hard-sleep", "no-hard-sleep/good.ts")).toEqual([]);
  });
});

describe("brittle-selector", () => {
  it("flags layout-bound selectors", async () => {
    expect(lines(await lint("brittle-selector", "brittle-selector/bad.ts"))).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it("accepts stable selectors", async () => {
    expect(await lint("brittle-selector", "brittle-selector/good.ts")).toEqual([]);
  });
});

describe("skipped-test", () => {
  it("flags focused tests (error) and unexplained skips (warning)", async () => {
    const f = await lint("skipped-test", "skipped-test/bad.ts");
    expect(f.map((x) => [x.location.line, x.severity])).toEqual([
      [1, "error"],
      [2, "error"],
      [5, "warning"],
      [7, "warning"],
      [9, "warning"],
    ]);
  });
  it("accepts explained and conditional skips", async () => {
    expect(await lint("skipped-test", "skipped-test/good.ts")).toEqual([]);
  });
});

describe("suppression comments", () => {
  it("silences only the named rule on the targeted line", async () => {
    const content = await readFile("fixtures/suppression/suppressed.ts", "utf8");
    const f = await runRules([{ path: "s.ts", content }], allRules, { rules: {} });
    expect(f.map((x) => [x.location.line, x.ruleId])).toEqual([[13, "no-hard-sleep"]]);
  });
});

describe("config", () => {
  it("overrides severity and can turn rules off", async () => {
    const content = "test('a', async ({page}) => { await page.waitForTimeout(1); expect(page).toBeTruthy(); });";
    const f = await runRules([{ path: "a.ts", content }], allRules, { rules: { "no-hard-sleep": "error" } });
    expect(f).toHaveLength(1);
    expect(f[0]?.severity).toBe("error");
    expect(await runRules([{ path: "a.ts", content }], allRules, { rules: { "no-hard-sleep": "off" } })).toEqual([]);
  });
});
