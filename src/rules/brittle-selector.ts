import { callArgs, calleeName, calleeText, loc, stringValue } from "../adapters/js-utils.js";
import type { Rule } from "../core/types.js";

const ALWAYS_SELECTOR = new Set(["locator", "$", "$$", "$eval", "$$eval", "querySelector", "querySelectorAll", "waitForSelector"]);
const PAGE_ACTIONS = new Set(["click", "dblclick", "fill", "type", "check", "uncheck", "hover", "textContent", "innerText"]);
const BY_SELECTOR = /^By\.(?:xpath|css|cssSelector)$/;
const ENGINE_PREFIX = /^(?:text|role|id|data-testid|testid|internal:)/i;

export function analyzeSelector(raw: string, forceXpath = false): string | undefined {
  const sel = raw.trim();
  if (ENGINE_PREFIX.test(sel)) return undefined;
  const xpath = forceXpath || /^(?:xpath=|\.?\/|\(\/)/.test(sel);
  if (xpath) {
    const path = sel.replace(/^xpath=/, "");
    if (/\[\s*(?:\d+|last\(\)[^\]]*)\s*\]|position\(\)/.test(path)) return "XPath depends on element position";
    if (/^\/[^/]/.test(path)) return "absolute XPath breaks on any layout change";
    if (path.split("/").filter(Boolean).length >= 5) return "very long XPath chain";
    return undefined;
  }
  if (/:(?:nth-child|nth-of-type|nth-last-child|first-child|last-child)\b/.test(sel)) return "CSS depends on element position";
  if (sel.split(">").length - 1 >= 3) return "deep CSS child chain";
  if (/\.(?:css|jss|sc|emotion)-[A-Za-z0-9_-]{4,}/.test(sel)) return "auto-generated CSS class name";
  return undefined;
}

export const brittleSelector: Rule = {
  id: "brittle-selector",
  description: "Selector is tied to layout or generated names and breaks easily",
  defaultSeverity: "warning",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"],
  requiresAst: true,
  check({ ast, report }) {
    if (!ast) return;
    for (const call of ast.root.descendantsOfType("call_expression")) {
      const name = calleeName(call);
      const callee = calleeText(call);
      const args = callArgs(call);

      if (name === "nth" && args[0]?.type === "number" && args[0].text !== "0") {
        report({ message: `Positional locator .nth(${args[0].text}); prefer a role, label or test id.`, location: loc(call) });
        continue;
      }

      const fn = call.childForFieldName("function");
      const objectText = fn?.type === "member_expression" ? (fn.childForFieldName("object")?.text ?? "") : "";
      const isSelectorCall =
        ALWAYS_SELECTOR.has(name) || BY_SELECTOR.test(callee) || (PAGE_ACTIONS.has(name) && /(?:^|\.)(?:page|frame)$/.test(objectText));
      if (!isSelectorCall) continue;

      const value = stringValue(args[0]);
      if (value === undefined) continue;
      const reason = analyzeSelector(value, callee === "By.xpath");
      if (reason) {
        report({ message: `Brittle selector "${value}": ${reason}. Prefer getByRole / getByTestId or a stable attribute.`, location: loc(call) });
      }
    }
  },
};
