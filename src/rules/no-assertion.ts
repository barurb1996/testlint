import { calleeName, calleeText } from "../adapters/js-utils.js";
import type { SyntaxNode } from "../parsers/tree-sitter.js";
import type { Rule } from "../core/types.js";
import { hasJavaAssertion } from "./java/no-assertion.js";

const ASSERT_NAME = /^(?:expect|assert|verify|ensure|validate|check|should|fail)/i;
const BAILOUT = /^(?:test|it)\.(?:skip|fixme|fail)$/;

function hasAssertion(body: SyntaxNode): boolean {
  for (const call of body.descendantsOfType("call_expression")) {
    const text = calleeText(call);
    if (BAILOUT.test(text)) return true;
    if (ASSERT_NAME.test(calleeName(call)) || ASSERT_NAME.test(text)) return true;
  }
  // chai: foo.should.equal(...) / foo.should.be.true
  return body.descendantsOfType("member_expression").some((m) => m.childForFieldName("property")?.text === "should");
}

export const noAssertion: Rule = {
  id: "no-assertion",
  description: "Test has no assertion, so it can only fail by throwing",
  defaultSeverity: "error",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java"],
  requiresAst: true,
  check({ ast, report }) {
    for (const t of ast?.tests ?? []) {
      if (t.modifier === "skip" || t.modifier === "fixme" || t.implicitAssertion) continue;
      const ok = ast?.language === "java" ? hasJavaAssertion(t.body) : hasAssertion(t.body);
      if (!ok) {
        report({
          message: `Test "${t.name}" has no assertion. Add an assertion, or a helper named verify*/assert*/check*.`,
          location: t.location,
        });
      }
    }
  },
};
