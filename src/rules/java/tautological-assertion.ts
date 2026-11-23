import { invArgs, invName, invObject, isJavaLiteral } from "../../adapters/java-utils.js";
import { loc } from "../../adapters/js-utils.js";
import type { RuleContext } from "../../core/types.js";
import type { SyntaxNode } from "../../parsers/tree-sitter.js";

const BOOLEAN_ASSERTS = new Set(["assertTrue", "assertFalse"]);
const EQUALITY_ASSERTS = new Set(["assertEquals", "assertSame", "assertArrayEquals"]);
const FLUENT_EQUALS = new Set(["isEqualTo", "isSameAs", "isEqualByComparingTo"]);

const sameSimple = (a: SyntaxNode, b: SyntaxNode): boolean => a.text === b.text && !a.text.includes("(");

export function checkJava({ ast, report }: RuleContext): void {
  if (!ast) return;
  for (const call of ast.root.descendantsOfType("method_invocation")) {
    const name = invName(call);
    const args = invArgs(call);

    // assertTrue(true) / assertFalse(false) always pass; assertTrue(false) is a deliberate failure, not flagged.
    const alwaysPasses = args.some((a) => (name === "assertTrue" && a.type === "true") || (name === "assertFalse" && a.type === "false"));
    if (BOOLEAN_ASSERTS.has(name)) {
      if (alwaysPasses) report({ message: `${name}(${args.find((a) => a.type === "true" || a.type === "false")?.text}) always passes and tests nothing.`, location: loc(call) });
      continue;
    }

    if (EQUALITY_ASSERTS.has(name)) {
      const pair = args.findIndex((a, i) => i < args.length - 1 && sameSimple(a, args[i + 1] as SyntaxNode));
      if (pair >= 0) {
        report({ message: `${name}: ${args[pair]?.text} is compared with itself.`, location: loc(call) });
      }
      continue;
    }

    // AssertJ: assertThat(x).isEqualTo(x), assertThat(true).isTrue()
    const receiver = call.childForFieldName("object");
    if (receiver?.type === "method_invocation" && invName(receiver) === "assertThat" && invObject(receiver) === "") {
      const subject = invArgs(receiver)[0];
      if (isJavaLiteral(subject)) {
        report({ message: `assertThat(${subject?.text}) asserts on a literal; assert on a real value.`, location: loc(receiver) });
      } else if (subject && FLUENT_EQUALS.has(name) && args[0] && sameSimple(subject, args[0])) {
        report({ message: `${subject.text} is compared with itself.`, location: loc(receiver) });
      }
    }
  }
}
