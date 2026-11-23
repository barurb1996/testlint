import type { Finding } from "./types.js";

interface Directive {
  kind: "next-line" | "line" | "file";
  line: number;
  /** Empty = all rules. */
  rules: string[];
}

const DIRECTIVE = /testlint-disable-(next-line|line|file)\b([^\n]*)/;

function parseDirectives(content: string): Directive[] {
  const out: Directive[] = [];
  content.split("\n").forEach((text, i) => {
    const m = DIRECTIVE.exec(text);
    if (!m) return;
    const list = (m[2] ?? "").split(/\s--\s|\*\//)[0] ?? "";
    out.push({
      kind: m[1] as Directive["kind"],
      line: i + 1,
      rules: list.split(/[,\s]+/).filter((r) => /^[a-z][a-z0-9-]*$/.test(r)),
    });
  });
  return out;
}

/** Drops findings silenced by `testlint-disable-next-line|line|file [rule-ids] [-- reason]` comments. */
export function applySuppressions(findings: Finding[], content: string): Finding[] {
  const directives = parseDirectives(content);
  if (directives.length === 0) return findings;
  return findings.filter((f) => {
    return !directives.some((d) => {
      if (d.rules.length > 0 && !d.rules.includes(f.ruleId)) return false;
      if (d.kind === "file") return true;
      if (d.kind === "line") return f.location.line === d.line;
      return f.location.line === d.line + 1;
    });
  });
}
