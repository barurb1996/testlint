import type { SyntaxNode } from "../parsers/tree-sitter.js";

export const JAVA_LITERAL_TYPES = new Set([
  "true",
  "false",
  "null_literal",
  "decimal_integer_literal",
  "hex_integer_literal",
  "octal_integer_literal",
  "binary_integer_literal",
  "decimal_floating_point_literal",
  "string_literal",
  "character_literal",
]);

export function isJavaLiteral(node: SyntaxNode | undefined): boolean {
  return !!node && JAVA_LITERAL_TYPES.has(node.type);
}

/** Method name of a `method_invocation`: `Thread.sleep(1)` -> `sleep`. */
export function invName(call: SyntaxNode): string {
  return call.childForFieldName("name")?.text ?? "";
}

/** Receiver text of a `method_invocation`: `Thread.sleep(1)` -> `Thread`; empty for unqualified calls. */
export function invObject(call: SyntaxNode): string {
  return call.childForFieldName("object")?.text.replace(/\s+/g, "") ?? "";
}

export function invArgs(call: SyntaxNode): SyntaxNode[] {
  const args = call.childForFieldName("arguments");
  return args ? args.namedChildren.filter((n) => n.type !== "line_comment" && n.type !== "block_comment") : [];
}

/** Value of a regular (non text-block) string literal. */
export function javaString(node: SyntaxNode | undefined): string | undefined {
  if (node?.type !== "string_literal" || node.text.startsWith('"""')) return undefined;
  return node.text.slice(1, -1);
}

export type AnnotationNode = SyntaxNode;

/** Simple name of an annotation: `@org.junit.Test(...)` -> `Test`. */
export function annotationName(annotation: SyntaxNode): string {
  const raw = annotation.childForFieldName("name")?.text ?? "";
  return raw.split(".").pop() ?? raw;
}

/** Annotations written on a declaration (class, method, field). */
export function annotationsOf(declaration: SyntaxNode): AnnotationNode[] {
  const modifiers = declaration.namedChildren.find((c) => c.type === "modifiers");
  return modifiers ? modifiers.namedChildren.filter((c) => c.type === "annotation" || c.type === "marker_annotation") : [];
}

/** `key = value` pairs of an annotation: `@Test(enabled = false)` -> { enabled: <false node> }. */
export function annotationPairs(annotation: SyntaxNode): Map<string, SyntaxNode> {
  const out = new Map<string, SyntaxNode>();
  const list = annotation.childForFieldName("arguments");
  for (const pair of list?.namedChildren ?? []) {
    if (pair.type !== "element_value_pair") continue;
    const key = pair.childForFieldName("key")?.text;
    const value = pair.childForFieldName("value");
    if (key && value) out.set(key, value);
  }
  return out;
}

/** Positional (non key=value) annotation arguments: `@Disabled("why")` -> [<"why">]. */
export function annotationPositional(annotation: SyntaxNode): SyntaxNode[] {
  const list = annotation.childForFieldName("arguments");
  return (list?.namedChildren ?? []).filter((c) => c.type !== "element_value_pair" && !c.type.endsWith("comment"));
}
