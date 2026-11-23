import { invName, invObject, javaString } from "../adapters/java-utils.js";
import { calleeName, calleeText } from "../adapters/js-utils.js";
import type { Rule, RuleContext } from "../core/types.js";
import type { Language, SyntaxNode } from "../parsers/tree-sitter.js";

// Word-boundary match: `checkLogin` / `assertThat` / `verify_ok` yes, `checkoutPage` / `expected` no.
const ASSERT_PREFIX = /^(?:[Ee]xpect|[Aa]ssert|[Vv]erify|[Ee]nsure|[Vv]alidate|[Cc]heck|[Ss]hould|[Ff]ail)(?![a-z])/;
// The same words at a camelCase boundary inside a name: `searchAndValidate`, `runVerify`.
const ASSERT_INNER = /[a-z0-9_](?:Expect|Assert|Verify|Ensure|Validate|Check|Should|Fail)(?![a-z])/;

const isAssertName = (name: string): boolean => ASSERT_PREFIX.test(name) || ASSERT_INNER.test(name);

// Custom matchers exposed by page objects: channelsPage.toBeVisible(), page.toHaveTitle()
const MATCHER_NAME = /^to(?:Be|Have|Contain|Match|Equal|Throw)/;
// Queries / waits that throw when the condition is not met, so they act as implicit assertions.
const IMPLICIT_JS = /^(?:(?:get|find)(?:All)?By\w*|until|waitForURL|waitForSelector)$/; // Testing Library, selenium-webdriver, Playwright
const CYPRESS_EXISTENCE = /^cy\.(?:get|contains|find\w*)$/;
const IMPLICIT_JAVA = /^(?:until|then$)/; // WebDriverWait.until, Awaitility.until/untilAsserted, RestAssured .then()
const BAILOUT = /^(?:test|it)\.(?:skip|fixme|fail)$/;

const MAX_HELPER_DEPTH = 3;

function isJava(language: Language): boolean {
  return language === "java";
}

function callsIn(body: SyntaxNode, language: Language): SyntaxNode[] {
  return body.descendantsOfType(isJava(language) ? "method_invocation" : "call_expression");
}

const FEATURE_RUNNER = /^run(?:Features?|Scenarios?)(?:Test)?$/;

function runsFeatureFile(call: SyntaxNode): boolean {
  if (FEATURE_RUNNER.test(invName(call))) return true;
  const args = call.childForFieldName("arguments");
  if (args?.descendantsOfType("string_literal").some((l) => javaString(l)?.includes(".feature"))) return true;
  return invObject(call).startsWith("Runner") && invName(call) === "path";
}

function isAssertionCall(call: SyntaxNode, language: Language): boolean {
  if (isJava(language)) {
    const name = invName(call);
    if (isAssertName(name) || IMPLICIT_JAVA.test(name)) return true;
    // Karate / Cucumber runners: the assertions live in the .feature file the call executes.
    return runsFeatureFile(call);
  }
  const text = calleeText(call);
  if (BAILOUT.test(text) || CYPRESS_EXISTENCE.test(text)) return true;
  const name = calleeName(call);
  if (IMPLICIT_JS.test(name) || MATCHER_NAME.test(name)) return true;
  // sinon.assert.calledWith, chai.assert.equal, t.expect(...)
  // driver.wait(until.titleIs(..)) has the segment `until`
  return text.split(".").some((segment) => isAssertName(segment) || segment === "until");
}

/** Name of a call that may refer to a helper defined in the same file: `helper()`, `this.helper()`, Java `helper()`. */
function localCallName(call: SyntaxNode, language: Language): string | undefined {
  if (isJava(language)) {
    const object = call.childForFieldName("object");
    return !object || object.text === "this" ? invName(call) : undefined;
  }
  const fn = call.childForFieldName("function");
  if (fn?.type === "identifier") return fn.text;
  if (fn?.type === "member_expression" && fn.childForFieldName("object")?.text === "this") {
    return fn.childForFieldName("property")?.text;
  }
  return undefined;
}

/** Functions and methods defined in the file, by name, so helper calls can be followed. */
function indexHelpers(root: SyntaxNode, language: Language): Map<string, SyntaxNode[]> {
  const index = new Map<string, SyntaxNode[]>();
  const add = (name: string | undefined, body: SyntaxNode | null | undefined): void => {
    if (!name || !body) return;
    const list = index.get(name) ?? [];
    list.push(body);
    index.set(name, list);
  };

  if (isJava(language)) {
    for (const m of root.descendantsOfType("method_declaration")) {
      add(m.childForFieldName("name")?.text, m.childForFieldName("body"));
    }
    return index;
  }
  for (const f of root.descendantsOfType(["function_declaration", "method_definition"])) {
    add(f.childForFieldName("name")?.text, f.childForFieldName("body"));
  }
  for (const d of root.descendantsOfType("variable_declarator")) {
    const value = d.childForFieldName("value");
    if (value && ["arrow_function", "function_expression", "function"].includes(value.type)) {
      add(d.childForFieldName("name")?.text, value.childForFieldName("body"));
    }
  }
  return index;
}

function hasAssertion(
  body: SyntaxNode,
  language: Language,
  helpers: Map<string, SyntaxNode[]>,
  seen = new Set<number>(),
  depth = 0,
): boolean {
  const calls = callsIn(body, language);
  if (calls.some((c) => isAssertionCall(c, language))) return true;
  // chai: foo.should.equal(...) / foo.should.be.true
  if (!isJava(language) && body.descendantsOfType("member_expression").some((m) => m.childForFieldName("property")?.text === "should")) {
    return true;
  }
  if (depth >= MAX_HELPER_DEPTH) return false;
  for (const call of calls) {
    const name = localCallName(call, language);
    for (const helper of (name && helpers.get(name)) || []) {
      if (seen.has(helper.id)) continue;
      seen.add(helper.id);
      if (hasAssertion(helper, language, helpers, seen, depth + 1)) return true;
    }
  }
  return false;
}

function checkFeature({ feature, report }: RuleContext): void {
  if (!feature || feature.isKarate) return;
  const backgroundAsserts = feature.background.some((s) => s.type === "Outcome");
  for (const sc of feature.scenarios) {
    if (sc.steps.length === 0 || backgroundAsserts || sc.steps.some((s) => s.type === "Outcome")) continue;
    report({ message: `Scenario "${sc.name}" has no Then step, so it verifies nothing.`, location: sc.location });
  }
}

export const noAssertion: Rule = {
  id: "no-assertion",
  description: "Test has no assertion, so it can only fail by throwing",
  defaultSeverity: "error",
  extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java", ".feature"],
  requiresAst: true,
  check(ctx) {
    if (ctx.feature) return checkFeature(ctx);
    const { ast, report } = ctx;
    if (!ast || ast.tests.length === 0) return;
    const helpers = indexHelpers(ast.root, ast.language);
    for (const t of ast.tests) {
      if (t.modifier === "skip" || t.modifier === "fixme" || t.implicitAssertion) continue;
      if (!hasAssertion(t.body, ast.language, helpers)) {
        report({
          message: `Test "${t.name}" has no assertion. Add an assertion, or a helper named verify*/assert*/check*.`,
          location: t.location,
        });
      }
    }
  },
};
