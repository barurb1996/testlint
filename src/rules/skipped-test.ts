import { callArgs, calleeText, isFunctionNode, loc, stringValue } from "../adapters/js-utils.js";
import { hasNearbyComment } from "../adapters/comments.js";
import type { Rule } from "../core/types.js";
import { checkJava } from "./java/skipped-test.js";

const MODIFIED = /^(?:test|it|describe|test\.describe(?:\.(?:serial|parallel))?)\.(skip|only|fixme)$/;
const PREFIXED = /^(xit|xtest|xdescribe|fit|fdescribe)$/;

export const skippedTest: Rule = {
  id: "skipped-test",
  description: "Skipped or focused (.only) tests silently reduce coverage",
  defaultSeverity: "warning",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java"],
  requiresAst: true,
  check(ctx) {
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
