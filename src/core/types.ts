import type { GherkinFeature } from "../adapters/gherkin.js";
import type { TestCase } from "../adapters/js-tests.js";
import type { Language, SyntaxNode } from "../parsers/tree-sitter.js";

export type Severity = "error" | "warning" | "info";

/** Position in a source file. Lines and columns are 1-based. */
export interface Location {
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
}

/** A single problem reported by a rule. */
export interface Finding {
  ruleId: string;
  severity: Severity;
  message: string;
  file: string;
  location: Location;
}

/** What a rule sees: one source file, already read from disk. */
export interface SourceFile {
  path: string;
  content: string;
}

/** Syntax tree plus framework-level view of a file. Only set for languages with a parser. */
export interface ParsedSource {
  language: Language;
  root: SyntaxNode;
  /** Test cases found by the framework adapter (empty when none / unsupported language). */
  tests: TestCase[];
}

export interface RuleContext {
  file: SourceFile;
  /** Present when the file's language has a parser and the rule sets `requiresAst`. */
  ast?: ParsedSource;
  /** Present for `.feature` files that are valid Gherkin. */
  feature?: GherkinFeature;
  /** Report a problem. The runner fills in ruleId, file and default severity. */
  report(problem: { message: string; location: Location; severity?: Severity }): void;
}

export interface Rule {
  id: string;
  description: string;
  defaultSeverity: Severity;
  /** File extensions the rule applies to, e.g. [".ts", ".java"]. Empty = all. */
  extensions?: string[];
  /** Set to have the runner parse the file and pass `ctx.ast`. */
  requiresAst?: boolean;
  check(context: RuleContext): void;
}

/** What a project-wide rule sees: every scanned file at once. */
export interface ProjectContext {
  files: SourceFile[];
  report(file: string, problem: { message: string; location: Location; severity?: Severity }): void;
}

/** A rule that needs to compare files with each other (e.g. feature steps vs step definitions). */
export interface ProjectRule {
  id: string;
  description: string;
  defaultSeverity: Severity;
  check(context: ProjectContext): Promise<void>;
}
