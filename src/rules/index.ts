import type { ProjectRule, Rule } from "../core/types.js";
import { brittleSelector } from "./brittle-selector.js";
import { duplicateScenario } from "./duplicate-scenario.js";
import { noAssertion } from "./no-assertion.js";
import { noHardSleep } from "./no-hard-sleep.js";
import { undefinedStep, unusedStepDefinition } from "./project/step-bindings.js";
import { skippedTest } from "./skipped-test.js";
import { tautologicalAssertion } from "./tautological-assertion.js";
import { technicalStep } from "./technical-step.js";

/** Rules that look at one file at a time. */
export const allRules: Rule[] = [
  noAssertion,
  tautologicalAssertion,
  noHardSleep,
  brittleSelector,
  skippedTest,
  duplicateScenario,
  technicalStep,
];

/** Rules that compare files with each other. */
export const projectRules: ProjectRule[] = [undefinedStep, unusedStepDefinition];
