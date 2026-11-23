import { invName, invObject } from "../../adapters/java-utils.js";
import { loc } from "../../adapters/js-utils.js";
import type { RuleContext } from "../../core/types.js";

// Thread.sleep(..), TimeUnit.SECONDS.sleep(..), SECONDS.sleep(..) after a static import
const SLEEP_RECEIVER = /^(?:Thread|TimeUnit(?:\.[A-Z_]+)?|[A-Z_]{3,})$/;

export function checkJava({ ast, report }: RuleContext): void {
  if (!ast) return;
  for (const call of ast.root.descendantsOfType("method_invocation")) {
    const name = invName(call);
    const object = invObject(call);
    const hit =
      (name === "sleep" && SLEEP_RECEIVER.test(object)) || (name === "sleepUninterruptibly" && object.endsWith("Uninterruptibles"));
    if (hit) {
      report({
        message: `Hard sleep (${object}.${name}). Use an explicit wait (e.g. WebDriverWait with ExpectedConditions) instead.`,
        location: loc(call),
      });
    }
  }
}
