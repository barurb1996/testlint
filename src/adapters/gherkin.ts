import { AstBuilder, GherkinClassicTokenMatcher, Parser } from "@cucumber/gherkin";
import { IdGenerator, type FeatureChild, type RuleChild, type Step, type Tag } from "@cucumber/messages";
import type { Location } from "../core/types.js";

export type StepType = "Context" | "Action" | "Outcome";

export interface GherkinStep {
  keyword: string;
  /** Step text without the keyword. */
  text: string;
  /** Given = Context, When = Action, Then = Outcome; And/But/* inherit the previous step's type. */
  type: StepType;
  location: Location;
  /** Doc string content or data table cells attached to the step, if any. */
  argument?: string;
}

export interface GherkinTag {
  name: string;
  location: Location;
}

export interface GherkinScenario {
  name: string;
  tags: GherkinTag[];
  steps: GherkinStep[];
  location: Location;
  outline: boolean;
  /** First Examples row as { column: value }, used to fill <placeholders>. */
  firstExample?: Record<string, string>;
  /** All Examples rows, for duplicate detection. */
  examples: string[][];
}

export interface GherkinFeature {
  name: string;
  tags: GherkinTag[];
  background: GherkinStep[];
  /** All scenarios, including those nested in `Rule:` blocks. */
  scenarios: GherkinScenario[];
  location: Location;
  /** Karate feature (uses `*` steps / its DSL). Cucumber conventions do not apply to these. */
  isKarate: boolean;
}

const KARATE_DSL = /^(?:url\s|method\s|status\s+\d|match\s|def\s|request\s|path\s|param\s|header\s|configure\s|call\s|read\()/;

const loc = (l: { line: number; column?: number }): Location => ({ line: l.line, column: l.column ?? 1 });

/** Parses a .feature file. Returns undefined when the file is not valid Gherkin. */
export function parseFeature(content: string): GherkinFeature | undefined {
  let doc;
  try {
    const parser = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher());
    doc = parser.parse(content);
  } catch {
    return undefined;
  }
  const feature = doc.feature;
  if (!feature) return undefined;

  const toSteps = (raw: readonly Step[], start: StepType): GherkinStep[] => {
    let previous: StepType = start;
    return raw.map((s) => {
      const type: StepType =
        s.keywordType === "Context" || s.keywordType === "Action" || s.keywordType === "Outcome" ? s.keywordType : previous;
      previous = type;
      const argument = s.docString?.content ?? (s.dataTable ? JSON.stringify(s.dataTable.rows.map((r) => r.cells.map((c) => c.value))) : undefined);
      return { keyword: s.keyword.trim(), text: s.text, type, location: loc(s.location), argument };
    });
  };

  const scenarios: GherkinScenario[] = [];
  let background: GherkinStep[] = [];
  const toTag = (t: Tag): GherkinTag => ({ name: t.name, location: loc(t.location) });
  const visit = (children: readonly (FeatureChild | RuleChild)[]): void => {
    for (const child of children) {
      if (child.background) background = toSteps(child.background.steps, "Context");
      else if ("rule" in child && child.rule) visit(child.rule.children);
      else if (child.scenario) {
        const sc = child.scenario;
        const tables = sc.examples;
        const header = tables[0]?.tableHeader?.cells.map((c) => c.value) ?? [];
        const firstRow = tables[0]?.tableBody[0]?.cells.map((c) => c.value);
        scenarios.push({
          name: sc.name,
          tags: sc.tags.map(toTag),
          steps: toSteps(sc.steps, "Context"),
          location: loc(sc.location),
          outline: tables.length > 0,
          firstExample: firstRow ? Object.fromEntries(header.map((h, i) => [h, firstRow[i] ?? ""])) : undefined,
          examples: tables.flatMap((t) => t.tableBody.map((r) => r.cells.map((c) => c.value))),
        });
      }
    }
  };
  visit(feature.children);

  const allSteps = [...background, ...scenarios.flatMap((s) => s.steps)];
  const karate = allSteps.some((s) => s.keyword === "*") || allSteps.filter((s) => KARATE_DSL.test(s.text)).length >= 2;

  return {
    name: feature.name,
    tags: feature.tags.map(toTag),
    background,
    scenarios,
    location: loc(feature.location),
    isKarate: karate,
  };
}
