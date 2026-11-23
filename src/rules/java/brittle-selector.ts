import { annotationName, annotationPairs, invArgs, invName, invObject, javaString } from "../../adapters/java-utils.js";
import { loc } from "../../adapters/js-utils.js";
import type { RuleContext } from "../../core/types.js";
import { analyzeSelector } from "../selectors.js";

const FIX = "Prefer id, name, a data-test attribute or an accessible role.";

export function checkJava({ ast, report }: RuleContext): void {
  if (!ast) return;

  for (const call of ast.root.descendantsOfType("method_invocation")) {
    const name = invName(call);
    const object = invObject(call);
    const args = invArgs(call);

    // By.xpath("..") / By.cssSelector("..") / Selenide $x("..") / $("..")
    let selector: string | undefined;
    let forceXpath = false;
    if (object === "By" && (name === "xpath" || name === "cssSelector")) {
      selector = javaString(args[0]);
      forceXpath = name === "xpath";
    } else if (object === "" && (name === "$x" || name === "$" || name === "$$")) {
      selector = javaString(args[0]);
      forceXpath = name === "$x";
    }
    if (selector !== undefined) {
      const reason = analyzeSelector(selector, forceXpath);
      if (reason) report({ message: `Brittle selector "${selector}": ${reason}. ${FIX}`, location: loc(call) });
      continue;
    }

    // driver.findElements(...).get(3)
    const receiver = call.childForFieldName("object");
    if (name === "get" && receiver?.type === "method_invocation" && invName(receiver) === "findElements") {
      const index = args[0];
      if (index?.type === "decimal_integer_literal" && index.text !== "0") {
        report({ message: `Positional lookup findElements(...).get(${index.text}). ${FIX}`, location: loc(call) });
      }
    }
  }

  // @FindBy(xpath = "...", css = "...")
  for (const annotation of ast.root.descendantsOfType("annotation")) {
    if (annotationName(annotation) !== "FindBy") continue;
    const pairs = annotationPairs(annotation);
    for (const [key, forceXpath] of [["xpath", true], ["css", false]] as const) {
      const value = javaString(pairs.get(key));
      if (value === undefined) continue;
      const reason = analyzeSelector(value, forceXpath);
      if (reason) report({ message: `Brittle @FindBy ${key} "${value}": ${reason}. ${FIX}`, location: loc(annotation) });
    }
  }
}
