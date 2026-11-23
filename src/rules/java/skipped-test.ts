import { hasNearbyComment } from "../../adapters/comments.js";
import { annotationName, annotationPairs, annotationPositional, javaString } from "../../adapters/java-utils.js";
import { loc } from "../../adapters/js-utils.js";
import type { RuleContext } from "../../core/types.js";
import type { SyntaxNode } from "../../parsers/tree-sitter.js";

const SKIP_ANNOTATIONS = new Set(["Disabled", "Ignore"]);
const TEST_ANNOTATIONS = new Set(["Test", "ParameterizedTest", "RepeatedTest"]);

/** `@Disabled("why")`, `@Ignore(FIREFOX)` (condition), `@Ignore(value = EDGE, reason = "why")`: any non-empty argument counts. */
function hasReason(annotation: SyntaxNode): boolean {
  const pairs = annotationPairs(annotation);
  const candidates = [...annotationPositional(annotation), ...["value", "reason", "description"].map((k) => pairs.get(k))];
  return candidates.some((c) => c !== undefined && (javaString(c) === undefined || javaString(c)?.trim() !== ""));
}

export function checkJava({ ast, file, report }: RuleContext): void {
  if (!ast) return;
  const lines = file.content.split("\n");

  for (const annotation of ast.root.descendantsOfType(["marker_annotation", "annotation"])) {
    const name = annotationName(annotation);
    const disabledByFlag = TEST_ANNOTATIONS.has(name) && annotationPairs(annotation).get("enabled")?.type === "false";
    if (!SKIP_ANNOTATIONS.has(name) && !disabledByFlag) continue;

    const location = loc(annotation);
    if (hasReason(annotation) || hasNearbyComment(lines, location.line)) continue;

    const label = disabledByFlag ? `@${name}(enabled = false)` : `@${name}`;
    report({ message: `Skipped test (${label}) without a reason. Add one (e.g. @Disabled("why")) or a comment, or delete the test.`, location });
  }
}
