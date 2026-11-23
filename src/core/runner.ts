import { extname } from "node:path";
import { findJavaTests } from "../adapters/java-tests.js";
import { findJsTests } from "../adapters/js-tests.js";
import { languageFor, parseSource } from "../parsers/tree-sitter.js";
import type { Config } from "./config.js";
import { applySuppressions } from "./suppress.js";
import { looksLikeTestPath } from "./testfile.js";
import type { Finding, ParsedSource, Rule, SourceFile } from "./types.js";

async function parseFile(file: SourceFile): Promise<{ ast: ParsedSource; dispose: () => void } | undefined> {
  const language = languageFor(extname(file.path));
  if (!language) return undefined;
  const tree = await parseSource(language, file.content);
  const root = tree.rootNode;
  const tests = language === "java" ? findJavaTests(root) : findJsTests(root);
  return { ast: { language, root, tests }, dispose: () => tree.delete() };
}

export async function runRules(
  files: SourceFile[],
  rules: Rule[],
  config: Pick<Config, "rules"> & Partial<Pick<Config, "allFiles">>,
): Promise<Finding[]> {
  const all: Finding[] = [];

  for (const file of files) {
    const ext = extname(file.path);
    const active = rules.filter(
      (r) => config.rules[r.id] !== "off" && (!r.extensions?.length || r.extensions.includes(ext)),
    );
    if (active.length === 0) continue;

    const parsed = active.some((r) => r.requiresAst) ? await parseFile(file) : undefined;
    // AST rules only make sense on test code: skip production files unless `allFiles` is set.
    const isTestCode = config.allFiles || (parsed ? parsed.ast.tests.length > 0 : false) || looksLikeTestPath(file.path);
    const fileFindings: Finding[] = [];
    try {
      for (const rule of active) {
        if (rule.requiresAst && !isTestCode) continue;
        const override = config.rules[rule.id];
        rule.check({
          file,
          ast: rule.requiresAst ? parsed?.ast : undefined,
          report: ({ message, location, severity }) => {
            fileFindings.push({
              ruleId: rule.id,
              severity: (override && override !== "off" ? override : undefined) ?? severity ?? rule.defaultSeverity,
              message,
              file: file.path,
              location,
            });
          },
        });
      }
    } finally {
      parsed?.dispose();
    }
    all.push(...applySuppressions(fileFindings, file.content));
  }

  return all.sort(
    (a, b) => a.file.localeCompare(b.file) || a.location.line - b.location.line || a.location.column - b.location.column,
  );
}
