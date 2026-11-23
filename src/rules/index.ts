import type { Rule } from "../core/types.js";
import { brittleSelector } from "./brittle-selector.js";
import { noAssertion } from "./no-assertion.js";
import { noHardSleep } from "./no-hard-sleep.js";
import { skippedTest } from "./skipped-test.js";
import { tautologicalAssertion } from "./tautological-assertion.js";

/** Built-in rules. */
export const allRules: Rule[] = [noAssertion, tautologicalAssertion, noHardSleep, brittleSelector, skippedTest];
