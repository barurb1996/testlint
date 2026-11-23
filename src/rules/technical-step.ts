import type { Rule } from "../core/types.js";

// Selectors, locator APIs and DOM details leaking into business-readable steps.
const TECHNICAL = /(?:\/\/[a-z*]|\[@\w|\bxpath\b|\bcss\s+selector\b|\bselector\b|\bBy\.\w+|data-test(?:id)?\b|\bquerySelector\w*|\bgetElement\w*\()/i;

export const technicalStep: Rule = {
  id: "technical-step",
  description: "Step exposes selectors or DOM details instead of describing behaviour",
  defaultSeverity: "warning",
  extensions: [".feature"],
  check({ feature, report }) {
    if (!feature || feature.isKarate) return;
    const steps = [...feature.background, ...feature.scenarios.flatMap((sc) => sc.steps)];
    for (const step of steps) {
      if (TECHNICAL.test(step.text)) {
        report({
          message: `Step "${step.text}" describes how (selector/DOM), not what. Move locators into the step definition.`,
          location: step.location,
        });
      }
    }
  },
};
