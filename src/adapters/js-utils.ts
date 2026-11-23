import type { Location } from "../core/types.js";
import type { SyntaxNode } from "../parsers/tree-sitter.js";

export function loc(node: SyntaxNode): Location {
  return {
    line: node.startPosition.row + 1,
    column: node.startPosition.column + 1,
    endLine: node.endPosition.row + 1,
    endColumn: node.endPosition.column + 1,
  };
}

/** Text of the called expression: `page.locator`, `expect`, `test.skip`. */
export function calleeText(call: SyntaxNode): string {
  return (call.childForFieldName("function") ?? call.childForFieldName("constructor"))?.text.replace(/\s+/g, "") ?? "";
}

/** Last segment of the callee: `page.locator` -> `locator`. */
export function calleeName(call: SyntaxNode): string {
  const fn = call.childForFieldName("function");
  if (!fn) return "";
  if (fn.type === "member_expression") return fn.childForFieldName("property")?.text ?? "";
  return fn.text;
}

export function callArgs(call: SyntaxNode): SyntaxNode[] {
  const args = call.childForFieldName("arguments");
  return args ? args.namedChildren.filter((n) => n.type !== "comment") : [];
}

/** String value of a plain string or substitution-free template literal. */
export function stringValue(node: SyntaxNode | undefined): string | undefined {
  if (!node) return undefined;
  if (node.type === "string") return node.text.slice(1, -1);
  if (node.type === "template_string" && node.descendantsOfType("template_substitution").length === 0) {
    return node.text.slice(1, -1);
  }
  return undefined;
}

export const LITERAL_TYPES = new Set(["true", "false", "number", "string", "null", "undefined"]);

export function isLiteral(node: SyntaxNode | undefined): boolean {
  if (!node) return false;
  return LITERAL_TYPES.has(node.type) || stringValue(node) !== undefined;
}

export function isFunctionNode(node: SyntaxNode): boolean {
  return ["arrow_function", "function_expression", "function", "generator_function"].includes(node.type);
}
