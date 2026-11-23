import { callArgs, calleeText, isLiteral, loc } from "../adapters/js-utils.js";
import type { Rule } from "../core/types.js";
import type { SyntaxNode } from "../parsers/tree-sitter.js";
import { checkJava } from "./java/tautological-assertion.js";

const SAME_VALUE_MATCHERS = new Set(["toBe", "toEqual", "toStrictEqual"]);
const ASSERT_SAME = /^assert(?:\.(?:equal|strictEqual|deepEqual|deepStrictEqual))?$/;
const ASSERT_TRUTHY = /^assert(?:\.(?:ok|isTrue|isOk))?$/;

/** Walks up from `expect(x)` to the matcher call: expect(x).not.toBe(y) -> { matcher: "toBe", args: [y] }. */
function matcherOf(expectCall: SyntaxNode): { matcher: string; args: SyntaxNode[]; negated: boolean } | undefined {
  let cur = expectCall;
  let negated = false;
  for (;;) {
    const member = cur.parent;
    if (member?.type !== "member_expression" || member.childForFieldName("object")?.id !== cur.id) return undefined;
    const prop = member.childForFieldName("property")?.text ?? "";
    if (prop === "resolves" || prop === "rejects") return undefined;
    const next = member.parent;
    if (next?.type === "call_expression" && next.childForFieldName("function")?.id === member.id) {
      return { matcher: prop, args: callArgs(next), negated };
    }
    if (prop === "not") negated = !negated;
    cur = member;
  }
}

function sameSimpleExpression(a: SyntaxNode, b: SyntaxNode): boolean {
  return a.text === b.text && !a.text.includes("(");
}

export const tautologicalAssertion: Rule = {
  id: "tautological-assertion",
  description: "Assertion compares a literal or a value with itself, so it can never meaningfully fail",
  defaultSeverity: "error",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java"],
  requiresAst: true,
  check(ctx) {
    const { ast, report } = ctx;
    if (!ast) return;
    if (ast.language === "java") return checkJava(ctx);
    for (const call of ast.root.descendantsOfType("call_expression")) {
      const callee = calleeText(call);

      if (callee === "expect" || callee === "expect.soft") {
        const subject = callArgs(call)[0];
        if (!subject) continue;
        const m = matcherOf(call);
        if (!m) continue;
        const expected = m.args[0];
        const deliberateFailure =
          !m.negated && SAME_VALUE_MATCHERS.has(m.matcher) && isLiteral(expected) && expected?.text !== subject.text;
        if (deliberateFailure) {
          continue; // expect(true).toBe(false): the "must not get here" idiom, always fails
        } else if (isLiteral(subject)) {
          report({ message: `Asserting on the literal ${subject.text} proves nothing; assert on a real value.`, location: loc(call) });
        } else if (!m.negated && SAME_VALUE_MATCHERS.has(m.matcher) && m.args[0] && sameSimpleExpression(subject, m.args[0])) {
          report({ message: `${subject.text} is compared with itself.`, location: loc(call) });
        }
        continue;
      }

      const args = callArgs(call);
      if (ASSERT_TRUTHY.test(callee) && args[0]?.type === "true") {
        report({ message: "assert(true) always passes.", location: loc(call) });
      } else if (ASSERT_SAME.test(callee) && args[0] && args[1] && sameSimpleExpression(args[0], args[1])) {
        report({ message: `${args[0].text} is compared with itself.`, location: loc(call) });
      }
    }
  },
};
