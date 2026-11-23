import type { GherkinScenario } from "../adapters/gherkin.js";
import type { Rule } from "../core/types.js";

const signature = (sc: GherkinScenario): string =>
  JSON.stringify([sc.steps.map((s) => [s.text, s.argument ?? ""]), sc.examples]);

export const duplicateScenario: Rule = {
  id: "duplicate-scenario",
  description: "Two scenarios in a feature have identical steps (and examples)",
  defaultSeverity: "warning",
  extensions: [".feature"],
  check({ feature, report }) {
    // Karate scenarios are stateful sequences: the same call after a state change is not a copy.
    if (!feature || feature.isKarate) return;
    const seen = new Map<string, GherkinScenario>();
    for (const sc of feature.scenarios) {
      if (sc.steps.length === 0) continue;
      const sig = signature(sc);
      const first = seen.get(sig);
      if (first) {
        report({
          message: `Scenario "${sc.name}" has the same steps as "${first.name}" (line ${first.location.line}).`,
          location: sc.location,
        });
      } else {
        seen.set(sig, sc);
      }
    }
  },
};
