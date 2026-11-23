/** True if a comment sits on the same line or the line directly above (1-based `line`). */
export function hasNearbyComment(lines: string[], line: number): boolean {
  const same = lines[line - 1] ?? "";
  const prev = (lines[line - 2] ?? "").trim();
  return /\/\/|\/\*/.test(same) || prev.startsWith("//") || prev.startsWith("*") || prev.endsWith("*/");
}
