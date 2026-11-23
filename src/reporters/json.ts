import type { Finding } from "../core/types.js";

export function formatJson(findings: Finding[], filesScanned: number): string {
  return JSON.stringify({ filesScanned, findings }, null, 2) + "\n";
}
