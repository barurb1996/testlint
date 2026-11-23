import type { Finding } from "../core/types.js";

export function formatConsole(findings: Finding[], filesScanned: number): string {
  if (findings.length === 0) return `testlint: no problems found (${filesScanned} files scanned)\n`;

  const lines: string[] = [];
  let current = "";
  for (const f of findings) {
    if (f.file !== current) {
      current = f.file;
      lines.push("", current);
    }
    lines.push(`  ${f.location.line}:${f.location.column}  ${f.severity.padEnd(7)} ${f.message}  [${f.ruleId}]`);
  }
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  lines.push("", `${findings.length} problems (${errors} errors, ${warnings} warnings) in ${filesScanned} files`, "");
  return lines.join("\n");
}
