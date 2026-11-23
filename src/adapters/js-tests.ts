import type { Location } from "../core/types.js";
import type { SyntaxNode } from "../parsers/tree-sitter.js";
import { callArgs, calleeText, isFunctionNode, loc, stringValue } from "./js-utils.js";

export type TestModifier = "skip" | "only" | "fixme";

export interface TestCase {
  name: string;
  modifier?: TestModifier;
  call: SyntaxNode;
  body: SyntaxNode;
  /** The test declares its own expectation, e.g. @Test(expected = X.class). */
  implicitAssertion?: boolean;
  location: Location;
}

const PLAIN_TEST = /^(?:test|it)$/;
const MODIFIED_TEST = /^(?:test|it)\.(skip|only|fixme)$/;
const X_TEST = /^(xit|xtest|fit)$/;

function classify(callee: string): { isTest: boolean; modifier?: TestModifier } {
  if (PLAIN_TEST.test(callee)) return { isTest: true };
  const m = MODIFIED_TEST.exec(callee);
  if (m) return { isTest: true, modifier: m[1] as TestModifier };
  const x = X_TEST.exec(callee);
  if (x) return { isTest: true, modifier: x[1] === "fit" ? "only" : "skip" };
  return { isTest: false };
}

/** Finds Jest / Vitest / Playwright / Mocha style test cases: `test('name', () => {...})`. */
export function findJsTests(root: SyntaxNode): TestCase[] {
  const tests: TestCase[] = [];
  for (const call of root.descendantsOfType("call_expression")) {
    const { isTest, modifier } = classify(calleeText(call));
    if (!isTest) continue;
    const args = callArgs(call);
    const name = stringValue(args[0]);
    const fn = args.find(isFunctionNode);
    if (name === undefined || !fn) continue;
    const body = fn.childForFieldName("body") ?? fn;
    tests.push({ name, modifier, call, body, location: loc(call) });
  }
  return tests;
}
