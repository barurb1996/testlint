import { callArgs, calleeName, calleeText, loc } from "../adapters/js-utils.js";
import type { Rule } from "../core/types.js";
import { checkJava } from "./java/no-hard-sleep.js";

export const noHardSleep: Rule = {
  id: "no-hard-sleep",
  description: "Fixed sleeps make tests slow and flaky; wait for a condition instead",
  defaultSeverity: "warning",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java"],
  requiresAst: true,
  check(ctx) {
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
    // await new Promise(r => setTimeout(r, 1000))
    for (const n of ast.root.descendantsOfType("new_expression")) {
      if (n.childForFieldName("constructor")?.text !== "Promise") continue;
      const usesTimeout = n.descendantsOfType("call_expression").some((c) => calleeText(c) === "setTimeout");
      if (usesTimeout) {
        report({ message: "Hard sleep via setTimeout in a Promise. Wait for a condition instead.", location: loc(n) });
      }
    }
  },
};
