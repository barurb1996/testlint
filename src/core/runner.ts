import { extname } from "node:path";
import type { Config } from "./config.js";
import type { Finding, Rule, SourceFile } from "./types.js";

export function runRules(files: SourceFile[], rules: Rule[], config: Pick<Config, "rules">): Finding[] {
  const findings: Finding[] = [];

  for (const file of files) {
    const ext = extname(file.path);
    for (const rule of rules) {
      const override = config.rules[rule.id];
      if (override === "off") continue;
      if (rule.extensions?.length && !rule.extensions.includes(ext)) continue;

      rule.check({
        file,
        report: ({ message, location, severity }) => {
          findings.push({
            ruleId: rule.id,
            severity: severity ?? override ?? rule.defaultSeverity,
            message,
            file: file.path,
            location,
          });
        },
      });
    }
  }

  return findings.sort(
    (a, b) => a.file.localeCompare(b.file) || a.location.line - b.location.line || a.location.column - b.location.column,
  );
}
