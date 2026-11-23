import { extname } from "node:path";
import { parseFeature, type GherkinScenario } from "../../adapters/gherkin.js";
import { collectStepDefinitions, type StepDefinition } from "../../cucumber/step-definitions.js";
import type { ProjectContext, ProjectRule } from "../../core/types.js";

/** Step text with <placeholders> replaced by the first Examples row, so outline steps can be matched. */
function concreteText(text: string, sc: GherkinScenario): string {
  return text.replace(/<([^>]+)>/g, (_, name: string) => sc.firstExample?.[name] ?? "x");
}

interface Analysis {
  definitions: StepDefinition[];
  /** Steps that matched no definition. */
  undefinedSteps: { file: string; text: string; location: { line: number; column: number } }[];
  usedPatterns: Set<StepDefinition>;
  featureCount: number;
}

const cache = new WeakMap<object, Promise<Analysis>>();

function analyse(ctx: ProjectContext): Promise<Analysis> {
  let result = cache.get(ctx.files);
  if (!result) {
    result = (async () => {
      const definitions = await collectStepDefinitions(ctx.files);
      const undefinedSteps: Analysis["undefinedSteps"] = [];
      const usedPatterns = new Set<StepDefinition>();
      let featureCount = 0;
      const matchCache = new Map<string, StepDefinition[]>();

      const match = (text: string): StepDefinition[] => {
        let hit = matchCache.get(text);
        if (!hit) {
          hit = definitions.filter((d) => !d.regex || d.regex.test(text));
          matchCache.set(text, hit);
        }
        return hit;
      };

      for (const file of ctx.files) {
        if (extname(file.path) !== ".feature") continue;
        const feature = parseFeature(file.content);
        if (!feature || feature.isKarate) continue;
        featureCount++;
        const check = (step: { text: string; location: { line: number; column: number } }, sc?: GherkinScenario): void => {
          const text = sc ? concreteText(step.text, sc) : step.text;
          const hit = match(text);
          if (hit.length === 0) undefinedSteps.push({ file: file.path, text: step.text, location: step.location });
          for (const d of hit) usedPatterns.add(d);
        };
        feature.background.forEach((s) => check(s));
        for (const sc of feature.scenarios) sc.steps.forEach((s) => check(s, sc));
      }
      return { definitions, undefinedSteps, usedPatterns, featureCount };
    })();
    cache.set(ctx.files, result);
  }
  return result;
}

export const undefinedStep: ProjectRule = {
  id: "undefined-step",
  description: "Feature step has no matching step definition",
  defaultSeverity: "warning",
  async check(ctx) {
    const { definitions, undefinedSteps } = await analyse(ctx);
    // Without any definitions in the scan, they probably live elsewhere (another module or a library): stay quiet.
    if (definitions.length === 0) return;
    for (const s of undefinedSteps) {
      ctx.report(s.file, { message: `Step "${s.text}" has no step definition.`, location: s.location });
    }
  },
};

export const unusedStepDefinition: ProjectRule = {
  id: "unused-step-definition",
  description: "Step definition is not used by any scanned feature",
  defaultSeverity: "warning",
  async check(ctx) {
    const { definitions, usedPatterns, featureCount } = await analyse(ctx);
    // Needs the features that use the definitions in the same scan.
    if (featureCount === 0) return;
    for (const d of definitions) {
      if (usedPatterns.has(d)) continue;
      ctx.report(d.file, {
        message: `Step definition "${d.pattern}" is not used by any scanned feature.`,
        location: d.location,
      });
    }
  },
};
