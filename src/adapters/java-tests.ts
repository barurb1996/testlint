import type { SyntaxNode } from "../parsers/tree-sitter.js";
import { annotationName, annotationPairs, annotationsOf } from "./java-utils.js";
import type { TestCase } from "./js-tests.js";
import { loc } from "./js-utils.js";

const TEST_ANNOTATIONS = new Set(["Test", "ParameterizedTest", "RepeatedTest"]);
const SKIP_ANNOTATIONS = new Set(["Disabled", "Ignore"]);
const EXCEPTION_KEYS = ["expected", "expectedExceptions", "expectedExceptionsMessageRegExp"];

/** Finds JUnit 4 / JUnit 5 / TestNG test methods (annotated with @Test, @ParameterizedTest, @RepeatedTest). */
export function findJavaTests(root: SyntaxNode): TestCase[] {
  const tests: TestCase[] = [];
  for (const method of root.descendantsOfType("method_declaration")) {
    const annotations = annotationsOf(method);
    const testAnnotation = annotations.find((a) => TEST_ANNOTATIONS.has(annotationName(a)));
    const body = method.childForFieldName("body");
    if (!testAnnotation || !body) continue;

    const pairs = annotationPairs(testAnnotation);
    const disabledByFlag = pairs.get("enabled")?.type === "false";
    const skipped = disabledByFlag || annotations.some((a) => SKIP_ANNOTATIONS.has(annotationName(a)));

    tests.push({
      name: method.childForFieldName("name")?.text ?? "<anonymous>",
      modifier: skipped ? "skip" : undefined,
      implicitAssertion: EXCEPTION_KEYS.some((k) => pairs.has(k)),
      call: method,
      body,
      location: loc(method),
    });
  }
  return tests;
}
