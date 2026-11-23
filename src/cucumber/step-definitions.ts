import { extname } from "node:path";
import { annotationName, annotationPairs, annotationPositional, invArgs, invName, invObject, javaString } from "../adapters/java-utils.js";
import { callArgs, loc, stringValue } from "../adapters/js-utils.js";
import type { Location, SourceFile } from "../core/types.js";
import { languageFor, parseSource } from "../parsers/tree-sitter.js";
import { patternToRegex } from "./expression.js";

export interface StepDefinition {
  pattern: string;
  /** Undefined when the pattern could not be compiled; such definitions are treated as matching everything. */
  regex: RegExp | undefined;
  file: string;
  location: Location;
}

const KEYWORDS = new Set(["Given", "When", "Then", "And", "But"]);
const HINT = /\b(?:Given|When|Then|And|But)\b/;

/** Finds Cucumber step definitions: Java annotations (@Given("...")) and cucumber-js calls (Given("...", fn)). */
export async function collectStepDefinitions(files: SourceFile[]): Promise<StepDefinition[]> {
  const defs: StepDefinition[] = [];
  for (const file of files) {
    const language = languageFor(extname(file.path));
    if (!language || !HINT.test(file.content)) continue;
    const tree = await parseSource(language, file.content);
    try {
      const add = (pattern: string | undefined, location: Location): void => {
        if (pattern === undefined) return;
        defs.push({ pattern, regex: patternToRegex(pattern), file: file.path, location });
      };

      if (language === "java") {
        for (const a of tree.rootNode.descendantsOfType("annotation")) {
          if (!KEYWORDS.has(annotationName(a))) continue;
          const arg = annotationPositional(a)[0] ?? annotationPairs(a).get("value");
          add(javaString(arg), loc(a));
        }
        // cucumber-java8 lambda style: Given("text", () -> { ... })
        for (const call of tree.rootNode.descendantsOfType("method_invocation")) {
          if (KEYWORDS.has(invName(call)) && invObject(call) === "") add(javaString(invArgs(call)[0]), loc(call));
        }
      } else {
        for (const call of tree.rootNode.descendantsOfType("call_expression")) {
          const fn = call.childForFieldName("function");
          if (fn?.type !== "identifier" || !KEYWORDS.has(fn.text)) continue;
          const first = callArgs(call)[0];
          if (!first) continue;
          if (first.type === "regex") {
            const text = first.text;
            add(text.slice(1, text.lastIndexOf("/")), loc(call));
          } else {
            add(stringValue(first), loc(call));
          }
        }
      }
    } finally {
      tree.delete();
    }
  }
  return defs;
}
