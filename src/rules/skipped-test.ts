import { callArgs, calleeText, isFunctionNode, loc, stringValue } from "../adapters/js-utils.js";
import { hasNearbyComment } from "../adapters/comments.js";
import type { Rule, RuleContext } from "../core/types.js";
import { checkJava } from "./java/skipped-test.js";

const MODIFIED = /^(?:test|it|describe|test\.describe(?:\.(?:serial|parallel))?)\.(skip|only|fixme)$/;
const PREFIXED = /^(xit|xtest|xdescribe|fit|fdescribe)$/;

const SKIP_TAG = /^@(?:skip|ignore|ignored|wip|pending|disabled|broken)$/i;

function checkFeature({ feature, file, report }: RuleContext): void {
  if (!feature || feature.isKarate) return; // Karate uses @ignore to mark helper features that are called, not skipped
  const lines = file.content.split("\n");
  const hasHashComment = (line: number): boolean =>
    /\s#/.test(lines[line - 1] ?? "") || (lines[line - 2] ?? "").trim().startsWith("#");
  const tags = [...feature.tags, ...feature.scenarios.flatMap((sc) => sc.tags)];
  for (const tag of tags) {
    if (!SKIP_TAG.test(tag.name) || hasHashComment(tag.location.line)) continue;
    report({ message: `Tag ${tag.name} disables a test without a reason. Add a "# why" comment on the same or previous line, or remove the test.`, location: tag.location });
  }
}

export const skippedTest: Rule = {
  id: "skipped-test",
  description: "Skipped or focused (.only) tests silently reduce coverage",
  defaultSeverity: "warning",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java", ".feature"],
  requiresAst: true,
  check(ctx) {
    if (ctx.feature) return checkFeature(ctx);
    const { ast, file, report } = ctx;
    if (!ast) return;
    if (ast.language === "java") return checkJava(ctx);
    const lines = file.content.split("\n");
    const hasComment = (line: number): boolean => hasNearbyComment(lines, line);

    for (const call of ast.root.descendantsOfType("call_expression")) {
      const callee = calleeText(call);
      const m = MODIFIED.exec(callee);
      const p = PREFIXED.exec(callee);
      if (!m && !p) continue;
      const kind = m ? m[1] : p?.[1] === "fit" || p?.[1] === "fdescribe" ? "only" : "skip";

      // Declaration form only: test.skip('name', fn). Conditional test.skip(cond, 'why') is intentional.
      const args = callArgs(call);
      if (stringValue(args[0]) === undefined || !args.some(isFunctionNode)) continue;

      const location = loc(call);
      if (kind === "only") {
        report({ message: `Focused test (${callee}) will silently skip every other test. Remove before merging.`, location, severity: "error" });
      } else if (!hasComment(location.line)) {
        report({ message: `Skipped test (${callee}) without an explanatory comment. Say why, or delete it.`, location });
      }
    }
  },
};
