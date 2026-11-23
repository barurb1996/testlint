import { invName } from "../../adapters/java-utils.js";
import type { SyntaxNode } from "../../parsers/tree-sitter.js";

// assertEquals, assertThat, assertThrows, verify (Mockito), fail, then/should (RestAssured, BDDMockito), expect...
const ASSERT_NAME = /^(?:assert|verify|expect|ensure|validate|check|should|fail|then$)/i;

export function hasJavaAssertion(body: SyntaxNode): boolean {
  return body.descendantsOfType("method_invocation").some((call) => ASSERT_NAME.test(invName(call)));
}
