import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { cucumberExpressionToRegex as re } from "../src/cucumber/expression.js";
import { runRules } from "../src/core/runner.js";
import { allRules, projectRules } from "../src/rules/index.js";

describe("cucumber expressions", () => {
  it("matches parameter types", () => {
    expect(re("I have {int} apples").test("I have 3 apples")).toBe(true);
    expect(re("I have {int} apples").test("I have many apples")).toBe(false);
    expect(re("a {string} user").test('a "bob" user')).toBe(true);
    expect(re("a {string} user").test("a bob user")).toBe(false);
    expect(re("price is {float}").test("price is 9.99")).toBe(true);
    expect(re("he sees {word}").test("he sees home")).toBe(true);
    expect(re("he sees {word}").test("he sees two words")).toBe(false);
    expect(re("it is {color}").test("it is dark red")).toBe(true); // unknown custom type: permissive
    expect(re("log {}").test("log anything at all")).toBe(true);
  });
  it("handles optional text and alternation", () => {
    const r = re("I have {int} cucumber(s)");
    expect(r.test("I have 1 cucumber")).toBe(true);
    expect(r.test("I have 5 cucumbers")).toBe(true);
    expect(re("I eat/drink water").test("I drink water")).toBe(true);
    expect(re("I eat/drink water").test("I run water")).toBe(false);
  });
  it("escapes regex characters and handles escaped parentheses", () => {
    expect(re("cost is $5.00 (approx)").test("cost is $5.00 ")).toBe(true);
    expect(re("a \\(literal\\) paren").test("a (literal) paren")).toBe(true);
    expect(re("a.b").test("axb")).toBe(false);
  });
});

async function load(paths: string[]) {
  return Promise.all(paths.map(async (path) => ({ path, content: await readFile(path, "utf8") })));
}

describe("step bindings", () => {
  it("reports undefined steps and unused definitions across Java, TS and feature files", async () => {
    const files = await load(["fixtures/steps/Steps.java", "fixtures/steps/steps.ts", "fixtures/steps/login.feature"]);
    const findings = await runRules(files, [], { rules: {} }, projectRules);
    const messages = findings.map((f) => `${f.ruleId}: ${f.message}`).sort();
    expect(messages).toEqual([
      'undefined-step: Step "something nobody implemented" has no step definition.',
      'unused-step-definition: Step definition "an unused ts step" is not used by any scanned feature.',
      'unused-step-definition: Step definition "unused step {int}" is not used by any scanned feature.',
    ]);
  });

  it("stays quiet when no step definitions are in the scan", async () => {
    const files = await load(["fixtures/steps/login.feature"]);
    expect(await runRules(files, [], { rules: {} }, projectRules)).toEqual([]);
  });

  it("stays quiet about unused definitions when no features are in the scan", async () => {
    const files = await load(["fixtures/steps/Steps.java", "fixtures/steps/steps.ts"]);
    expect(await runRules(files, [], { rules: {} }, projectRules)).toEqual([]);
  });

  it("can be switched off", async () => {
    const files = await load(["fixtures/steps/Steps.java", "fixtures/steps/steps.ts", "fixtures/steps/login.feature"]);
    const off = { "undefined-step": "off", "unused-step-definition": "off" } as const;
    expect(await runRules(files, [], { rules: off }, projectRules)).toEqual([]);
  });
});

describe("gherkin rules", () => {
  async function lintFeature(path: string) {
    const [file] = await load([path]);
    return runRules(file ? [file] : [], allRules, { rules: {} });
  }
  const pairs = (f: { location: { line: number }; ruleId: string }[]) => f.map((x) => `${x.location.line}:${x.ruleId}`);

  it("flags bad scenarios", async () => {
    expect(pairs(await lintFeature("fixtures/gherkin/bad.feature"))).toEqual([
      "1:skipped-test",
      "7:no-assertion",
      "13:no-hard-sleep",
      "14:technical-step",
      "17:skipped-test",
      "22:duplicate-scenario",
      "27:no-hard-sleep",
    ]);
  });
  it("accepts good scenarios", async () => {
    expect(await lintFeature("fixtures/gherkin/good.feature")).toEqual([]);
  });
  it("leaves Karate features alone", async () => {
    expect(await lintFeature("fixtures/gherkin/karate.feature")).toEqual([]);
  });
});
