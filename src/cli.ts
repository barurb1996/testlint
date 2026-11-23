#!/usr/bin/env node
import { parseArgs } from "node:util";
import { loadConfig } from "./core/config.js";
import { collectFiles } from "./core/files.js";
import { runRules } from "./core/runner.js";
import { allRules, projectRules } from "./rules/index.js";
import { formatConsole } from "./reporters/console.js";
import { formatJson } from "./reporters/json.js";

const HELP = `testlint - linter for test code

Usage:
  testlint [paths...] [--format console|json]
  testlint rules

Exit code: 1 if any error-level finding, otherwise 0.
`;

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: "string", default: "console" },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.help) {
    process.stdout.write(HELP);
    return 0;
  }

  if (positionals[0] === "rules") {
    const rows = [...allRules, ...projectRules];
    const width = Math.max(...rows.map((r) => r.id.length));
    for (const r of rows) process.stdout.write(`${r.id.padEnd(width)}  ${r.defaultSeverity.padEnd(7)}  ${r.description}\n`);
    return 0;
  }

  if (values.format !== "console" && values.format !== "json") {
    process.stderr.write(`Unknown format: ${values.format}\n`);
    return 2;
  }

  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const include = positionals.length > 0 ? positionals : config.include;
  const { files, skipped } = await collectFiles(cwd, include, config.exclude);
  for (const s of skipped) process.stderr.write(`testlint: skipped ${s.path} (${s.reason})\n`);
  const findings = await runRules(files, allRules, config, projectRules);

  const out = values.format === "json" ? formatJson(findings, files.length) : formatConsole(findings, files.length);
  process.stdout.write(out);
  return findings.some((f) => f.severity === "error") ? 1 : 0;
}

// Set exitCode instead of calling process.exit(): exit() can truncate large output still queued on a pipe.
main().then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    process.stderr.write(`testlint: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 2;
  },
);
