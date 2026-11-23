import { callArgs, calleeName, calleeText, loc } from "../adapters/js-utils.js";
import type { Rule, RuleContext } from "../core/types.js";
import type { SyntaxNode } from "../parsers/tree-sitter.js";
import { checkJava } from "./java/no-hard-sleep.js";

const MOCK_FACTORY = /^(?:mockImplementation|mockImplementationOnce|fn|spyOn)$/;

/** True if the node sits inside `jest.fn(...)` / `vi.fn(...)` / `.mockImplementation(...)`, i.e. simulated latency. */
function isInsideMock(node: SyntaxNode): boolean {
  for (let cur = node.parent; cur; cur = cur.parent) {
    if (cur.type === "call_expression" && MOCK_FACTORY.test(calleeName(cur))) return true;
  }
  return false;
}

const WAIT_STEP = /\b(?:wait|sleep|pause)\w*\b.{0,30}?(?:\d+(?:\.\d+)?|<[^>]+>)\s*(?:ms|milliseconds?|seconds?|secs?|minutes?|mins?)\b/i;

function checkFeature({ feature, report }: RuleContext): void {
  if (!feature || feature.isKarate) return;
  const steps = [...feature.background, ...feature.scenarios.flatMap((sc) => sc.steps)];
  for (const step of steps) {
    if (WAIT_STEP.test(step.text)) {
      report({ message: `Fixed wait in step "${step.text}". Wait for a condition instead ("... until the page shows X").`, location: step.location });
    }
  }
}

export const noHardSleep: Rule = {
  id: "no-hard-sleep",
  description: "Fixed sleeps make tests slow and flaky; wait for a condition instead",
  defaultSeverity: "warning",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java", ".feature"],
  requiresAst: true,
  check(ctx) {
    if (ctx.feature) return checkFeature(ctx);
    const { ast, report } = ctx;
    if (!ast) return;
    if (ast.language === "java") return checkJava(ctx);
    for (const call of ast.root.descendantsOfType("call_expression")) {
      const name = calleeName(call);
      const callee = calleeText(call);
      let what: string | undefined;
      if (name === "waitForTimeout") what = callee;
      else if (name === "sleep" || callee === "delay") what = callee;
      else if (callee === "cy.wait" && callArgs(call)[0]?.type === "number") what = callee;
      if (what) {
        report({
          message: `Hard sleep (${what}). Wait for an element, response or state instead (e.g. expect(locator).toBeVisible()).`,
          location: loc(call),
        });
      }
    }
    // await new Promise(r => setTimeout(r, 1000)); ignores setTimeout(r, 0) (flush the queue) and latency simulated inside mocks
    for (const n of ast.root.descendantsOfType("new_expression")) {
      if (n.childForFieldName("constructor")?.text !== "Promise") continue;
      const timeout = n.descendantsOfType("call_expression").find((c) => calleeText(c) === "setTimeout");
      if (!timeout) continue;
      const delay = callArgs(timeout)[1];
      if (delay?.type === "number" && Number(delay.text) === 0) continue;
      if (isInsideMock(n)) continue;
      report({ message: "Hard sleep via setTimeout in a Promise. Wait for a condition instead.", location: loc(n) });
    }
  },
};
