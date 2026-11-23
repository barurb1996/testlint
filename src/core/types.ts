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

export interface RuleContext {
  file: SourceFile;
  /** Report a problem. The runner fills in ruleId, file and default severity. */
  report(problem: { message: string; location: Location; severity?: Severity }): void;
}

export interface Rule {
  id: string;
  description: string;
  defaultSeverity: Severity;
  /** File extensions the rule applies to, e.g. [".ts", ".java"]. Empty = all. */
  extensions?: string[];
  check(context: RuleContext): void;
}
