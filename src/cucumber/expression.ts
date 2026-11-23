const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const PARAMETER_TYPES: Record<string, string> = {
  int: "-?\\d+",
  byte: "-?\\d+",
  short: "-?\\d+",
  long: "-?\\d+",
  biginteger: "-?\\d+",
  float: "-?(?:\\d+\\.?\\d*|\\.\\d+)",
  double: "-?(?:\\d+\\.?\\d*|\\.\\d+)",
  bigdecimal: "-?(?:\\d+\\.?\\d*|\\.\\d+)",
  word: "[^\\s]+",
  string: "\"[^\"]*\"|'[^']*'",
  "": ".*",
  any: ".*",
};

/** Splits on spaces that are not inside (...) or {...}. */
function splitWords(expr: string): string[] {
  const words: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i] as string;
    if (c === "\\") {
      cur += c + (expr[++i] ?? "");
      continue;
    }
    if (c === "(" || c === "{") depth++;
    if (c === ")" || c === "}") depth = Math.max(0, depth - 1);
    if (c === " " && depth === 0) {
      words.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  words.push(cur);
  return words;
}

function convertWord(word: string): string {
  let out = "";
  let hasSpecial = false;
  for (let i = 0; i < word.length; i++) {
    const c = word[i] as string;
    if (c === "\\") {
      out += escapeRegex(word[++i] ?? "");
    } else if (c === "{") {
      const end = word.indexOf("}", i);
      const name = word.slice(i + 1, end < 0 ? undefined : end);
      out += `(?:${PARAMETER_TYPES[name] ?? ".*"})`;
      i = end < 0 ? word.length : end;
      hasSpecial = true;
    } else if (c === "(") {
      const end = word.indexOf(")", i);
      const inner = word.slice(i + 1, end < 0 ? undefined : end);
      out += `(?:${convertWord(inner)})?`;
      i = end < 0 ? word.length : end;
      hasSpecial = true;
    } else {
      out += escapeRegex(c);
    }
  }
  if (!hasSpecial && word.includes("/") && !word.includes("\\")) {
    return `(?:${word.split("/").map(escapeRegex).join("|")})`; // alternation: color/colour
  }
  return out;
}

/** Converts a Cucumber Expression ("I have {int} cucumber(s)") to an anchored RegExp. */
export function cucumberExpressionToRegex(expression: string): RegExp {
  const source = splitWords(expression).map(convertWord).join(" ");
  return new RegExp(`^${source}$`);
}

/** Step definitions written as regular expressions start with ^ or end with $. */
export function looksLikeRegex(pattern: string): boolean {
  return pattern.startsWith("^") || pattern.endsWith("$");
}

export function patternToRegex(pattern: string): RegExp | undefined {
  try {
    return looksLikeRegex(pattern) ? new RegExp(pattern) : cucumberExpressionToRegex(pattern);
  } catch {
    return undefined;
  }
}
